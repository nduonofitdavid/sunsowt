"""Payment entry points; allocation and provider integration live in services."""

import hashlib
import hmac
import json
import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, Request, Response
from sqlmodel import select
from starlette.concurrency import run_in_threadpool

from app.api.deps import OptionalUserDep, SessionDep
from app.core.datetime import as_utc
from app.core.rate_limit import limiter
from app.model import BuyEventTicketIn, Event, Ticket, Transaction, TransactionStatusEnum
from app.services import payments
from app.services.tickets import ticket_qr_image

router = APIRouter(prefix="/payments", tags=["payments"])

def _release_provider_connection(session: SessionDep, transaction: Transaction) -> None:
  """Keep the loaded order snapshot while returning its connection to the pool."""
  session.expunge(transaction)
  session.rollback()

@router.post("/buy-ticket")
@limiter.limit("8/minute")
async def purchase_ticket(request: Request, response: Response, session: SessionDep, buy_ticket_payload: BuyEventTicketIn, user_s: OptionalUserDep):
  transaction, verification_token = await run_in_threadpool(
    payments.reserve_tickets, session, buy_ticket_payload, user_s
  )
  # Do not hold an inventory lock while waiting for an external network request.
  reference = transaction.transaction_reference
  expires_at = transaction.reservation_expires_at
  transaction_id = transaction.id
  await run_in_threadpool(_release_provider_connection, session, transaction)
  try:
    authorization_url = await payments.initialize_payment(transaction)
  except payments.PaymentProviderError as exc:
    await run_in_threadpool(payments.fail_initialization, session, transaction_id)
    raise HTTPException(
      status_code=502, detail="Payment service is unavailable. Please try again."
    ) from exc

  return {
    "payment_url": authorization_url,
    "reference": reference,
    "verification_token": verification_token,
    "reservation_expires_at": expires_at,
  }

@router.post("/webhook")
@limiter.limit("600/minute")
async def verify_payment_with_paystack(request: Request, response: Response, session: SessionDep, x_paystack_signature: Annotated[str | None, Header()] = None):
  secret = payments.provider_secret()
  body = bytearray()
  async for chunk in request.stream():
    body.extend(chunk)
    if len(body) > 262144:
      raise HTTPException(status_code=413, detail="Webhook payload is too large")

  raw_body = bytes(body)
  computed_signature = hmac.new(secret.encode(), raw_body, hashlib.sha512).hexdigest()
  if (
    not x_paystack_signature
    or not x_paystack_signature.isascii()
    or not hmac.compare_digest(computed_signature, x_paystack_signature)
  ):
    raise HTTPException(status_code=401, detail="Invalid webhook signature")

  try:
    payload = json.loads(raw_body)
  except (ValueError, UnicodeDecodeError) as exc:
    raise HTTPException(status_code=400, detail="Invalid webhook payload") from exc

  if not isinstance(payload, dict):
    raise HTTPException(status_code=400, detail="Invalid webhook payload")
  if payload.get("event") != "charge.success":
    return {"message": "Event ignored"}

  data = payload.get("data")
  reference = data.get("reference") if isinstance(data, dict) else None
  if not isinstance(reference, str) or not reference or len(reference) > 500:
    raise HTTPException(status_code=400, detail="Transaction reference missing")

  transaction = await run_in_threadpool(payments.find_transaction, session, reference)
  if transaction is None:
    # The merchant account may also receive transactions from another app.
    return {"message": "Transaction not managed by this application"}
  if transaction.transaction_status in (
    TransactionStatusEnum.SUCCESSFUL,
    TransactionStatusEnum.REFUNDED,
    TransactionStatusEnum.REVIEW_REQUIRED,
  ):
    return {"message": "Transaction already processed"}

  await run_in_threadpool(_release_provider_connection, session, transaction)
  try:
    verified_data = await payments.verify_payment(reference)
  except payments.PaymentProviderError as exc:
    # A non-2xx response prompts Paystack to retry without discarding payment.
    raise HTTPException(
      status_code=502, detail="Payment verification is temporarily unavailable"
    ) from exc
  await run_in_threadpool(payments.reconcile_payment, session, reference, verified_data)
  return {"message": "Payment processed"}

@router.get("/verify/{reference}")
@limiter.limit("30/minute")
async def verify_payment_user(request: Request, response: Response, session: SessionDep, reference: str, user_s: OptionalUserDep, x_verification_token: Annotated[str | None, Header()] = None):
  """verify the user's payment"""
  transaction = await run_in_threadpool(payments.find_transaction, session, reference)
  if transaction is None:
    raise HTTPException(status_code=404, detail="Transaction not found")
  payments.require_transaction_access(transaction, user_s, x_verification_token)

  if transaction.transaction_status in (
    TransactionStatusEnum.ONGOING,
    TransactionStatusEnum.FAILED,
  ):
    await run_in_threadpool(_release_provider_connection, session, transaction)
    try:
      verified_data = await payments.verify_payment(reference)
    except payments.PaymentProviderError as exc:
      raise HTTPException(
        status_code=502, detail="Payment verification is temporarily unavailable"
      ) from exc
    transaction = await run_in_threadpool(
      payments.reconcile_payment, session, reference, verified_data
    )

  return await run_in_threadpool(payments.transaction_result, session, transaction)

@router.get("/verify/{reference}/tickets/{ticket_id}/qr", response_class=Response)
@limiter.limit("30/minute")
def get_transaction_ticket_qr(request: Request, session: SessionDep, reference: str, ticket_id: uuid.UUID, user_s: OptionalUserDep, x_verification_token: Annotated[str | None, Header()] = None) -> Response:
  """Generate a ticket qr code for verifying the ticket."""
  transaction = payments.find_transaction(session, reference)
  if transaction is None:
    raise HTTPException(status_code=404, detail="Transaction not found")

  payments.require_transaction_access(transaction, user_s, x_verification_token)
  row = session.exec(
    select(Ticket, Event)
    .join(Event, Event.id == Ticket.event_id)
    .where(Ticket.id == ticket_id, Ticket.transaction_id == transaction.id)
  ).first()

  if row is None:
    raise HTTPException(status_code=404, detail="Ticket not found")

  ticket, event = row
  if (
    transaction.transaction_status != TransactionStatusEnum.SUCCESSFUL
    or ticket.alread_used
    or ticket.revoked
    or not event.is_active
    or as_utc(event.end_date) <= datetime.now(UTC)
  ):
    raise HTTPException(status_code=409, detail="This ticket is no longer available for admission")

  image = ticket_qr_image(ticket.id)

  return Response(
    content=image,
    media_type="image/png",
    headers={
      "Cache-Control": "private, no-store",
      "Content-Disposition": f'inline; filename="sunsowt-ticket-{ticket.id}.png"',
    },
  )
