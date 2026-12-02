"""Group passes by purchase while keeping received tickets private."""

import uuid
from collections import defaultdict

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlmodel import Session, select

from app.core.datetime import as_utc
from app.model import (
  AttendeeIn,
  Event,
  OrderDetail,
  OrderPage,
  OrderSummary,
  Ticket,
  TicketView,
  Transaction,
  TransactionStatusEnum,
  User,
)
from app.services.notifications import ensure_notifications_configured, queue_email
from app.services.ticket_delivery import (
  decode_ticket_claim,
  require_usable_ticket,
  ticket_email_context,
  ticket_status,
  ticket_view,
)


def _orders_query(user: User):
  received = select(Ticket.transaction_id).where(Ticket.recipient_user_id == user.id)
  return (
    select(Transaction, Event)
    .join(Event, Event.id == Transaction.event_id)
    .where(
      Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
      or_(Transaction.user_id == user.id, Transaction.id.in_(received)),
    )
  )


def _visible_tickets(session: Session, user: User, transaction_ids: list[uuid.UUID]) -> dict:
  groups = defaultdict(list)
  if not transaction_ids:
    return groups
  tickets = session.exec(
    select(Ticket)
    .join(Transaction, Transaction.id == Ticket.transaction_id)
    .where(
      Ticket.transaction_id.in_(transaction_ids),
      or_(Transaction.user_id == user.id, Ticket.recipient_user_id == user.id),
    )
    .order_by(Ticket.sequence_number, Ticket.id)
  ).all()
  for ticket in tickets:
    groups[ticket.transaction_id].append(ticket)
  return groups


def order_summary(
  transaction: Transaction, event: Event, tickets: list[Ticket], user: User
) -> OrderSummary:
  is_buyer = transaction.user_id == user.id
  states = [ticket_status(ticket, event) for ticket in tickets]
  return OrderSummary(
    id=transaction.id,
    event_id=event.id,
    event_title=event.title,
    event_image=event.image_path,
    location=event.location,
    start_date=as_utc(event.start_date),
    end_date=as_utc(event.end_date),
    ticket_type=transaction.ticket_type,
    ticket_count=len(tickets),
    available_count=states.count("issued"),
    used_count=states.count("used"),
    revoked_count=states.count("revoked"),
    assigned_count=sum(
      bool(
        ticket.attendee_email and ticket.attendee_email.lower() != transaction.buyer_email.lower()
      )
      for ticket in tickets
    ),
    claimed_count=sum(ticket.recipient_user_id is not None for ticket in tickets),
    total_price=transaction.total_price if is_buyer else None,
    transaction_reference=transaction.transaction_reference if is_buyer else None,
    date_created=as_utc(transaction.completed_at or transaction.created_at),
    is_buyer=is_buyer,
  )


def list_orders(session: Session, user: User, offset: int, limit: int) -> OrderPage:
  query = _orders_query(user)
  count = session.exec(select(func.count()).select_from(query.subquery())).one()
  # Paginate purchases first: a 20-pass purchase occupies exactly one card.
  rows = session.exec(
    query.order_by(Transaction.created_at.desc(), Transaction.id).offset(offset).limit(limit)
  ).all()
  tickets = _visible_tickets(session, user, [transaction.id for transaction, _ in rows])
  return OrderPage(
    count=count,
    offset=offset,
    limit=limit,
    orders=[
      order_summary(transaction, event, tickets[transaction.id], user)
      for transaction, event in rows
    ],
  )


def get_order(session: Session, user: User, order_id: uuid.UUID) -> OrderDetail:
  row = session.exec(_orders_query(user).where(Transaction.id == order_id)).first()
  if row is None:
    raise HTTPException(404, "Purchase not found")
  transaction, event = row
  tickets = _visible_tickets(session, user, [transaction.id])[transaction.id]
  summary = order_summary(transaction, event, tickets, user)
  return OrderDetail(
    **summary.model_dump(),
    tickets=[ticket_view(ticket, event, transaction, user.id) for ticket in tickets],
  )


def _lock_transaction(session: Session, order_id: uuid.UUID) -> Transaction:
  transaction = session.exec(
    select(Transaction)
    .where(Transaction.id == order_id)
    .with_for_update()
    .execution_options(populate_existing=True)
  ).first()
  if transaction is None or transaction.transaction_status != TransactionStatusEnum.SUCCESSFUL:
    raise HTTPException(404, "Purchase not found")
  return transaction


def _lock_ticket(session: Session, order_id: uuid.UUID, ticket_id: uuid.UUID) -> Ticket:
  ticket = session.exec(
    select(Ticket)
    .where(Ticket.id == ticket_id, Ticket.transaction_id == order_id)
    .with_for_update()
    .execution_options(populate_existing=True)
  ).first()
  if ticket is None:
    raise HTTPException(404, "Ticket not found")
  return ticket


def assign_recipient(
  session: Session, user: User, order_id: uuid.UUID, ticket_id: uuid.UUID, attendee: AttendeeIn
) -> TicketView:
  # Claims, assignment and payment finalization use the same transaction-first lock order.
  transaction = _lock_transaction(session, order_id)
  if transaction.user_id != user.id:
    raise HTTPException(404, "Purchase not found")
  ticket = _lock_ticket(session, order_id, ticket_id)
  event = session.get(Event, transaction.event_id)
  if event is None:
    raise HTTPException(404, "Event not found")
  require_usable_ticket(ticket, event)
  if ticket.recipient_user_id is not None:
    raise HTTPException(409, "A claimed ticket cannot be reassigned. Contact Sunsowt for help.")

  email = str(attendee.email or transaction.buyer_email).lower()
  own_email = email == transaction.buyer_email.lower()
  firstname = attendee.firstname or (transaction.buyer_firstname if own_email else None)
  lastname = attendee.lastname or (transaction.buyer_lastname if own_email else None)
  if (ticket.attendee_email, ticket.attendee_firstname, ticket.attendee_lastname) == (
    email,
    firstname,
    lastname,
  ):
    return ticket_view(ticket, event, transaction, user.id)

  ensure_notifications_configured()
  ticket.attendee_email = email
  ticket.attendee_firstname = firstname
  ticket.attendee_lastname = lastname
  ticket.delivery_version += 1
  session.add(ticket)
  queue_email(
    session,
    to_email=email,
    subject="Your Sunsowt ticket",
    template_name="ticket_purchase.html",
    context=ticket_email_context(ticket, event, transaction),
    ticket_id=str(ticket.id),
  )
  session.commit()
  return ticket_view(ticket, event, transaction, user.id)


def claim_ticket(session: Session, user: User, token: str) -> TicketView:
  claims = decode_ticket_claim(token)
  # The email alone never grants access: require the signed, current invitation too.
  if claims["email"].lower() != user.email.lower():
    raise HTTPException(403, "Sign in with the email address that received this ticket.")
  original = session.get(Ticket, claims["ticket_id"])
  if original is None:
    raise HTTPException(404, "Ticket not found")
  transaction = _lock_transaction(session, original.transaction_id)
  ticket = _lock_ticket(session, transaction.id, original.id)
  event = session.get(Event, ticket.event_id)
  if event is None:
    raise HTTPException(404, "Event not found")
  require_usable_ticket(ticket, event)
  if (
    ticket.delivery_version != claims["ver"]
    or (ticket.attendee_email or "").lower() != claims["email"].lower()
  ):
    raise HTTPException(
      409, "This ticket invitation was replaced. Ask the buyer for the latest email."
    )
  if ticket.recipient_user_id not in (None, user.id):
    raise HTTPException(409, "This ticket has already been claimed.")
  # A buyer already has access. Avoid locking their own pass against later assignment.
  if transaction.user_id != user.id and ticket.recipient_user_id is None:
    ticket.recipient_user_id = user.id
    session.add(ticket)
    session.commit()
  return ticket_view(ticket, event, transaction, user.id)
