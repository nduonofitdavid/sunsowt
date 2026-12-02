"""Reserved inventory, verified payments, and atomic ticket issuance.

All allocation paths acquire a PostgreSQL row lock on the event before reading
transaction capacity. Provider calls happen outside the inventory transaction.
"""

import hashlib
import hmac
import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import quote, urlparse

import httpx
from fastapi import HTTPException
from sqlalchemy import func, or_, update
from sqlmodel import Session, select

from app.api.lib.helpers import generate_ticket_context
from app.core.config import settings
from app.core.datetime import as_utc
from app.model import (
  BuyEventTicketIn,
  Event,
  Ticket,
  TicketHistory,
  TicketPrice,
  TicketStateEnum,
  TicketType,
  Transaction,
  TransactionStatusEnum,
  User,
)
from app.services.notifications import queue_email
from app.services.ticket_delivery import recipient_ticket_url

logger = logging.getLogger(__name__)


class PaymentProviderError(Exception):
  """The provider could not supply a trustworthy response."""


def provider_secret() -> str:
  secret = settings.PAYSTACK_SECRET_KEY
  if not secret:
    raise HTTPException(status_code=503, detail="Payments are not configured")
  return secret


async def _provider_request(method: str, path: str, **kwargs) -> dict:
  secret = provider_secret()
  try:
    async with httpx.AsyncClient(timeout=httpx.Timeout(15.0, connect=5.0)) as client:
      response = await client.request(
        method,
        f"{settings.PAYSTACK_BASE_URL.rstrip('/')}{path}",
        headers={"Authorization": f"Bearer {secret}"},
        **kwargs,
      )
      response.raise_for_status()
      payload = response.json()
    if (
      not isinstance(payload, dict)
      or payload.get("status") is not True
      or not isinstance(payload.get("data"), dict)
    ):
      raise PaymentProviderError("Invalid payment provider response")
    return payload["data"]
  except (httpx.HTTPError, ValueError) as exc:
    raise PaymentProviderError("Payment provider request failed") from exc


async def initialize_payment(transaction: Transaction) -> str:
  reference = transaction.transaction_reference
  data = await _provider_request(
    "POST",
    "/transaction/initialize",
    json={
      "email": transaction.buyer_email,
      "amount": transaction.total_price * 100,
      "currency": "NGN",
      "reference": reference,
      "callback_url": (
        f"{settings.FRONTEND_HOST.rstrip('/')}/payment/verify"
        f"?reference={quote(reference, safe='')}"
      ),
      # Fulfilment reads our database snapshot, never returned metadata.
      "metadata": {"transaction_id": str(transaction.id)},
    },
  )
  authorization_url = data.get("authorization_url")
  try:
    parsed_url = urlparse(authorization_url) if isinstance(authorization_url, str) else None
  except ValueError as exc:
    raise PaymentProviderError("Invalid payment authorization URL") from exc
  if (
    parsed_url is None
    or parsed_url.scheme != "https"
    or not parsed_url.netloc
    or data.get("reference") != reference
  ):
    raise PaymentProviderError("Invalid payment authorization response")
  return authorization_url


async def verify_payment(reference: str) -> dict:
  return await _provider_request("GET", f"/transaction/verify/{quote(reference, safe='')}")


def lock_event(session: Session, event_id: uuid.UUID) -> Event | None:
  """Serialize inventory and event changes until this transaction completes."""
  return session.exec(
    select(Event)
    .where(Event.id == event_id)
    .with_for_update()
    .execution_options(populate_existing=True)
  ).first()


def occupied_capacity(session: Session, event_id: uuid.UUID, now: datetime, exclude_transaction_id: uuid.UUID | None = None) -> int:
  """Count sold tickets and unexpired reservations while holding the event lock."""
  statement = select(func.coalesce(func.sum(Transaction.ticket_count), 0)).where(
    Transaction.event_id == event_id,
    or_(
      Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
      (
        (Transaction.transaction_status == TransactionStatusEnum.ONGOING)
        & (Transaction.reservation_expires_at > now)
      ),
    ),
  )

  if exclude_transaction_id is not None:
    statement = statement.where(Transaction.id != exclude_transaction_id)
  return int(session.exec(statement).one())


def _checkout_attendees(payload: BuyEventTicketIn, user: User | None) -> tuple[str, list[dict]]:
  """Keep buyer identity separate from optional guest delivery details."""
  legacy_emails = list(payload.email) if isinstance(payload.email, list) else [payload.email] * payload.count
  buyer_email = str(user.email if user else legacy_emails[0]).lower()
  buyer_firstname = user.firstname if user else payload.firstname
  buyer_lastname = user.lastname if user else payload.lastname
  attendees = []
  for index in range(payload.count):
    if payload.attendees is not None:
      supplied = payload.attendees[index]
      email = str(supplied.email or buyer_email).lower()
      firstname, lastname = supplied.firstname, supplied.lastname
    else:
      # Keep clients which still submit the original email string/list working.
      email = str(legacy_emails[index]).lower()
      firstname, lastname = None, None
    if email == buyer_email:
      firstname = firstname or buyer_firstname
      lastname = lastname or buyer_lastname
    attendees.append({"firstname": firstname, "lastname": lastname, "email": email})
  return buyer_email, attendees


def reserve_tickets(session: Session, payload: BuyEventTicketIn, user: User | None) -> tuple[Transaction, str | None]:
  provider_secret()
  if payload.count < 1 or payload.count > 20:
    raise HTTPException(status_code=400, detail="Choose between 1 and 20 tickets")

  buyer_email, attendees = _checkout_attendees(payload, user)

  now = datetime.now(UTC)
  event = lock_event(session, payload.event_id)
  if event is None or not event.is_active or as_utc(event.end_date) <= now:
    session.rollback()
    raise HTTPException(status_code=404, detail="Event is not available")
  if occupied_capacity(session, event.id, now) + payload.count > event.ticket_count:
    session.rollback()
    raise HTTPException(status_code=409, detail="Not enough tickets remain for this event")
  # Legacy catalogues may contain names which differ only by case. Resolve
  # against this event's prices rather than selecting an arbitrary global type.
  priced_types = session.exec(
    select(TicketPrice, TicketType)
    .join(TicketType, TicketType.id == TicketPrice.ticket_type_id)
    .where(
      TicketPrice.event_id == event.id,
      func.lower(TicketType.name) == payload.type.strip().lower(),
    )
  ).all()

  if not priced_types:
    session.rollback()
    raise HTTPException(status_code=404, detail="Ticket pricing is unavailable")
  if len(priced_types) != 1:
    session.rollback()
    raise HTTPException(status_code=409, detail="This event has conflicting ticket type names. Please contact support.")

  price, ticket_type = priced_types[0]
  if price.price <= 0:
    session.rollback()
    raise HTTPException(status_code=404, detail="Ticket pricing is unavailable")

  guest_token = None if user else secrets.token_urlsafe(32)
  transaction = Transaction(
    user_id=user.id if user else None,
    event_id=event.id,
    buyer_firstname=user.firstname if user else payload.firstname,
    buyer_lastname=user.lastname if user else payload.lastname,
    buyer_email=buyer_email,
    ticket_type_id=ticket_type.id,
    ticket_type=ticket_type.name,
    unit_price=price.price,
    total_price=price.price * payload.count,
    ticket_count=payload.count,
    transaction_reference=f"event-{uuid.uuid4()}",
    transaction_status=TransactionStatusEnum.ONGOING,
    reservation_expires_at=now + timedelta(minutes=settings.PAYMENT_RESERVATION_MINUTES),
    verification_token_hash=hashlib.sha256(guest_token.encode()).hexdigest()
    if guest_token
    else None,
    attendee_data={
      "attendees": attendees,
      "delivery_mode": payload.delivery_mode,
    },
  )
  session.add(transaction)
  session.commit()
  session.refresh(transaction)
  return transaction, guest_token


def fail_initialization(session: Session, transaction_id: uuid.UUID) -> None:
  # A webhook may have completed while the initialization response was lost.
  session.exec(
    update(Transaction)
    .where(
      Transaction.id == transaction_id,
      Transaction.transaction_status == TransactionStatusEnum.ONGOING,
    )
    .values(transaction_status=TransactionStatusEnum.FAILED)
    .execution_options(synchronize_session=False)
  )
  session.commit()


def find_transaction(session: Session, reference: str) -> Transaction | None:
  if not reference or len(reference) > 500:
    return None
  return session.exec(select(Transaction).where(Transaction.transaction_reference == reference)).first()


def require_transaction_access(transaction: Transaction, user: User | None, verification_token: str | None) -> None:
  if transaction.user_id is not None:
    if user is not None and user.id == transaction.user_id:
      return
  elif verification_token and transaction.verification_token_hash:
    supplied_hash = hashlib.sha256(verification_token.encode()).hexdigest()
    if hmac.compare_digest(supplied_hash, transaction.verification_token_hash):
      return
  raise HTTPException(status_code=403, detail="You cannot access this transaction")


def _mark_review(session: Session, transaction: Transaction, reason: str) -> Transaction:
  transaction.transaction_status = TransactionStatusEnum.REVIEW_REQUIRED
  transaction.review_reason = reason
  transaction.completed_at = datetime.now(UTC)
  session.add(transaction)
  session.commit()
  session.refresh(transaction)
  logger.error("Payment %s requires manual review: %s", transaction.id, reason)
  return transaction


def _ticket_email_context(event: Event, ticket: Ticket, now: datetime) -> dict:
  return generate_ticket_context(
    event.image_path,
    event.title,
    event.description,
    event.start_date,
    event.start_date,
    event.location,
    ticket.attendee_firstname,
    ticket.attendee_lastname,
    ticket.ticket_type,
    now,
  )


def _queue_purchase_notifications(session: Session, transaction: Transaction, event: Event, tickets: list[Ticket], now: datetime) -> None:
  buyer_email = transaction.buyer_email.lower()
  held_tickets = [ticket for ticket in tickets if ticket.attendee_email.lower() == buyer_email]
  # A group purchase has one receipt, while each guest gets only their own pass.
  if len(tickets) > 1 or not held_tickets:
    context = generate_ticket_context(
      event.image_path, event.title, event.description, event.start_date,
      event.start_date, event.location, transaction.buyer_firstname,
      transaction.buyer_lastname, transaction.ticket_type, now,
    )
    context.update({
      "transaction_id": str(transaction.id),
      "order_reference": transaction.transaction_reference,
      "ticket_count": transaction.ticket_count,
      "total_price": f"₦{transaction.total_price:,.0f}",
      "manage_url": f"{settings.FRONTEND_HOST.rstrip('/')}/account/orders/{transaction.id}" if transaction.user_id else "",
      # Guest checkout still has access to its own passes without emailing the
      # transaction's private verification secret or anyone else's ticket.
      "held_tickets": [
        {"number": ticket.sequence_number, "ticket_url": recipient_ticket_url(ticket, event)}
        for ticket in held_tickets
      ] if transaction.user_id is None else [],
    })
    queue_email(
      session, to_email=transaction.buyer_email, subject="Your Sunsowt booking",
      template_name="order_confirmation.html", context=context,
    )
  for ticket in tickets:
    if len(tickets) > 1 and ticket.attendee_email.lower() == buyer_email:
      continue
    context = _ticket_email_context(event, ticket, now)
    context.update({"ticket_url": recipient_ticket_url(ticket, event), "delivery_version": ticket.delivery_version})
    queue_email(
      session, to_email=ticket.attendee_email, subject="Your Sunsowt ticket",
      template_name="ticket_purchase.html", context=context, ticket_id=str(ticket.id),
    )


def reconcile_payment(session: Session, reference: str, data: dict) -> Transaction:
  transaction = find_transaction(session, reference)
  if transaction is None:
    raise HTTPException(status_code=404, detail="Transaction not found")
  event_id = transaction.event_id
  # Re-read after the lock so retries and concurrent finalizers share one state.
  session.rollback()
  event = lock_event(session, event_id)
  transaction = session.exec(
    select(Transaction)
    .where(Transaction.transaction_reference == reference)
    .with_for_update()
    .execution_options(populate_existing=True)
  ).one()

  if transaction.transaction_status in (
    TransactionStatusEnum.SUCCESSFUL,
    TransactionStatusEnum.REFUNDED,
    TransactionStatusEnum.REVIEW_REQUIRED,
  ):
    session.commit()
    return transaction
  if data.get("reference") != reference:
    return _mark_review(session, transaction, "Provider reference mismatch")

  payment_status = data.get("status")
  if payment_status != "success":
    if payment_status in ("failed", "abandoned", "reversed"):
      transaction.transaction_status = (
        TransactionStatusEnum.REFUNDED
        if payment_status == "reversed"
        else TransactionStatusEnum.FAILED
      )
      session.add(transaction)
    # In-progress responses must not revive released/expired reservations.
    session.commit()
    session.refresh(transaction)
    return transaction

  expected_amount = transaction.unit_price * transaction.ticket_count * 100
  if (
    data.get("currency") != "NGN"
    or not isinstance(data.get("amount"), int)
    or isinstance(data.get("amount"), bool)
    or data["amount"] != expected_amount
    or transaction.total_price * 100 != expected_amount
  ):
    return _mark_review(session, transaction, "Provider amount or currency mismatch")

  now = datetime.now(UTC)
  if (
    event is None
    or not event.is_active
    or as_utc(event.end_date) <= now
    or occupied_capacity(session, event_id, now, transaction.id) + transaction.ticket_count
    > event.ticket_count
  ):
    return _mark_review(session, transaction, "Payment received without available event capacity")
  attendees = (transaction.attendee_data or {}).get("attendees")

  if (
    not isinstance(attendees, list)
    or len(attendees) != transaction.ticket_count
    or any(not isinstance(attendee, dict) or not attendee.get("email") for attendee in attendees)
  ):
    return _mark_review(session, transaction, "Local attendee snapshot is unavailable")
  # The conditional transition and ticket sequence constraint guard allocation.
  result = session.exec(
    update(Transaction)
    .where(
      Transaction.id == transaction.id,
      Transaction.transaction_status.in_(
        [TransactionStatusEnum.ONGOING, TransactionStatusEnum.FAILED]
      ),
    )
    .values(transaction_status=TransactionStatusEnum.SUCCESSFUL, completed_at=now)
    .execution_options(synchronize_session=False)
  )

  if result.rowcount != 1:
    session.rollback()
    current = find_transaction(session, reference)
    if current is None:
      raise HTTPException(status_code=404, detail="Transaction not found")
    return current

  tickets = []
  for sequence, attendee in enumerate(attendees, start=1):
    ticket = Ticket(
      event_id=event_id,
      transaction_id=transaction.id,
      ticket_type_id=transaction.ticket_type_id,
      ticket_type=transaction.ticket_type,
      user_id=transaction.user_id,
      attendee_firstname=attendee.get("firstname"),
      attendee_lastname=attendee.get("lastname"),
      attendee_email=attendee["email"],
      sequence_number=sequence,
    )
    session.add(ticket)
    session.flush()
    session.add(
      TicketHistory(
        ticket_id=ticket.id,
        ticket_state=TicketStateEnum.ISSUED,
        performed_at=now,
        reason="Verified ticket purchase",
      )
    )
    tickets.append(ticket)
  _queue_purchase_notifications(session, transaction, event, tickets, now)
  session.commit()
  session.refresh(transaction)
  return transaction


def transaction_result(session: Session, transaction: Transaction) -> dict:
  statuses = {
    TransactionStatusEnum.SUCCESSFUL: ("success", "Your tickets are ready"),
    TransactionStatusEnum.FAILED: ("failed", "Payment was not completed"),
    TransactionStatusEnum.REFUNDED: ("refunded", "Payment was reversed or refunded"),
    TransactionStatusEnum.REVIEW_REQUIRED: (
      "review_required",
      "Payment needs review. Please contact support with your reference.",
    ),
  }
  payment_status, message = statuses.get(transaction.transaction_status, ("ongoing", "Payment is still processing"))
  tickets = session.exec(select(Ticket).where(Ticket.transaction_id == transaction.id).order_by(Ticket.sequence_number)).all()
  return {
    "status": payment_status,
    "message": message,
    "transaction_id": str(transaction.id),
    "reference": transaction.transaction_reference,
    "ticket_count": transaction.ticket_count,
    "tickets": [
      ticket.model_dump(
        include={
          "id",
          "event_id",
          "ticket_type",
          "attendee_firstname",
          "attendee_lastname",
          "attendee_email",
          "sequence_number",
          "alread_used",
          "revoked",
          "checked_in_at",
          "date_created",
        }
      )
      for ticket in tickets
    ],
  }
