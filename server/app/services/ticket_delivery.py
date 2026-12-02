"""Private ticket views and recipient links, separate from purchase ownership."""

import math
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import quote

import jwt
from fastapi import HTTPException
from jwt.exceptions import InvalidTokenError

from app.api.lib.helpers import generate_ticket_context
from app.core.config import settings
from app.core.datetime import as_utc
from app.core.security import ALGORITHM
from app.model import Event, Ticket, TicketView, Transaction


def ticket_status(ticket: Ticket, event: Event) -> str:
  if ticket.revoked:
    return "revoked"
  if ticket.alread_used or ticket.checked_in_at is not None:
    return "used"
  if as_utc(event.end_date) <= datetime.now(UTC):
    return "expired"
  if not event.is_active:
    return "unavailable"
  return "issued"


def require_usable_ticket(ticket: Ticket, event: Event) -> None:
  if ticket_status(ticket, event) != "issued":
    raise HTTPException(409, "This ticket is no longer available for admission")


def recipient_ticket_url(ticket: Ticket, event: Event) -> str:
  if not ticket.attendee_email:
    return f"{settings.FRONTEND_HOST}/tickets/{ticket.id}"
  now = datetime.now(UTC)
  token = jwt.encode(
    {
      "typ": "ticket_claim",
      "sub": str(ticket.id),
      "email": ticket.attendee_email.lower(),
      "ver": ticket.delivery_version,
      "iat": now,
      "exp": min(now + timedelta(days=7), as_utc(event.end_date)),
    },
    settings.SECRET_KEY,
    algorithm=ALGORITHM,
  )
  # Keep the possession token out of server access logs and Referer headers.
  return f"{settings.FRONTEND_HOST}/tickets/claim#token={quote(token, safe='')}"


def decode_ticket_claim(token: str) -> dict:
  try:
    payload = jwt.decode(
      token,
      settings.SECRET_KEY,
      algorithms=[ALGORITHM],
      options={"require": ["typ", "sub", "email", "ver", "iat", "exp"]},
    )
    if payload["typ"] != "ticket_claim" or type(payload["ver"]) is not int:
      raise ValueError("Invalid ticket claim")
    if not isinstance(payload["email"], str) or not payload["email"]:
      raise ValueError("Invalid ticket recipient")
    for claim in ("iat", "exp"):
      if type(payload[claim]) not in (int, float) or not math.isfinite(payload[claim]):
        raise ValueError("Invalid ticket claim time")
    if payload["exp"] <= payload["iat"]:
      raise ValueError("Invalid ticket claim lifetime")
    payload["ticket_id"] = uuid.UUID(payload["sub"])
    return payload
  except (InvalidTokenError, ValueError, TypeError, KeyError, AttributeError, OverflowError):
    raise HTTPException(
      400, "This ticket link has expired or is invalid. Ask the buyer to resend it."
    ) from None


def ticket_view(
  ticket: Ticket, event: Event, transaction: Transaction, viewer_id: uuid.UUID | None = None
) -> TicketView:
  is_buyer = viewer_id is None or transaction.user_id == viewer_id
  state = ticket_status(ticket, event)
  return TicketView(
    ticket_id=ticket.id,
    transaction_id=transaction.id,
    sequence_number=ticket.sequence_number,
    event_id=event.id,
    event_title=event.title,
    event_image=event.image_path,
    location=event.location,
    ticket_type=ticket.ticket_type,
    total_price=transaction.unit_price if is_buyer else None,
    date_created=as_utc(ticket.date_created),
    start_date=as_utc(event.start_date),
    end_date=as_utc(event.end_date),
    status=state,
    already_used=bool(ticket.alread_used),
    revoked=bool(ticket.revoked),
    checked_in_at=as_utc(ticket.checked_in_at) if ticket.checked_in_at else None,
    attendee_firstname=ticket.attendee_firstname,
    attendee_lastname=ticket.attendee_lastname,
    attendee_email=ticket.attendee_email,
    transaction_reference=transaction.transaction_reference if is_buyer else None,
    recipient_claimed=ticket.recipient_user_id is not None,
    can_assign=is_buyer and state == "issued" and ticket.recipient_user_id is None,
    qr_url=f"{settings.API_V1_STR}/users/my-tickets/{ticket.id}/qr",
  )


def ticket_email_context(ticket: Ticket, event: Event, transaction: Transaction) -> dict:
  context = generate_ticket_context(
    event.image_path,
    event.title,
    event.description,
    as_utc(event.start_date),
    as_utc(event.start_date),
    event.location,
    ticket.attendee_firstname,
    ticket.attendee_lastname,
    ticket.ticket_type,
    as_utc(transaction.completed_at or ticket.date_created),
  )
  context.update(
    ticket_url=recipient_ticket_url(ticket, event), delivery_version=ticket.delivery_version
  )
  return context
