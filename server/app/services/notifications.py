"""Transactional outbox with short PostgreSQL claims and bounded Mailgun retries.

Business transactions only queue mail. Dispatch opens independent sessions after
commit and releases database locks before contacting Mailgun. A crashed dispatch
can be reclaimed after two minutes; acceptance is therefore at least once.
"""

import hashlib
import hmac
import json
import logging
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import parse_qs, urlsplit

import httpx
from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder
from jinja2 import TemplateError
from sqlalchemy import Engine, or_, update
from sqlmodel import Session, select

from app.core.config import settings
from app.core.datetime import as_utc
from app.model import Event, NotificationOutbox, Ticket, Transaction, TransactionStatusEnum, User
from app.services.emails.mailgun import DeliveryError, send_message
from app.services.emails.rendering import TEMPLATES, render_email

logger = logging.getLogger(__name__)
MAX_ATTEMPTS = 6
CLAIM_LEASE = timedelta(minutes=2)


def ensure_notifications_configured():
  if not settings.emails_enabled:
    raise HTTPException(503, "Email delivery is not configured. Please try again later.")


def queue_email(session: Session, *, to_email: str, subject: str, template_name: str, context: dict, ticket_id: str | None = None):
  if template_name not in TEMPLATES:
    raise ValueError("Unsupported notification template")
  if not subject or len(subject) > 256 or "\r" in subject or "\n" in subject:
    raise ValueError("Invalid notification subject")
  message = NotificationOutbox(
    to_email=to_email,
    subject=subject,
    template_name=template_name,
    context=json.loads(json.dumps(jsonable_encoder(context))),
    ticket_id=ticket_id,
  )
  session.add(message)
  session.info["notifications_queued"] = True
  return message


def _claim_next(engine: Engine) -> NotificationOutbox | None:
  now = datetime.now(UTC)
  with Session(engine, expire_on_commit=False) as session:
    message = session.exec(
      select(NotificationOutbox)
      .where(
        NotificationOutbox.sent_at.is_(None),
        NotificationOutbox.failed_at.is_(None),
        NotificationOutbox.available_at <= now,
        NotificationOutbox.attempts < MAX_ATTEMPTS,
        or_(
          NotificationOutbox.claimed_at.is_(None),
          NotificationOutbox.claimed_at <= now - CLAIM_LEASE,
        ),
      )
      .order_by(NotificationOutbox.available_at, NotificationOutbox.created_at)
      .limit(1)
      .with_for_update(skip_locked=True)
    ).first()
    if message is None:
      return None
    message.claimed_at = now
    message.claim_token = uuid.uuid4()
    message.attempts += 1
    session.add(message)
    session.commit()
    return message


def _finish(engine: Engine, message: NotificationOutbox, error: DeliveryError | None, receipt: str | None):
  now = datetime.now(UTC)
  values = {"claimed_at": None, "claim_token": None}
  if error is None:
    values.update(sent_at=now, provider_message_id=receipt, last_error=None, context={})
  else:
    values["last_error"] = str(error)
    if not error.retryable or message.attempts >= MAX_ATTEMPTS:
      values["failed_at"] = now
    else:
      values["available_at"] = now + timedelta(seconds=min(60 * 2 ** (message.attempts - 1), 3600))

  with Session(engine) as session:
    session.exec(
      update(NotificationOutbox)
      .where(
        NotificationOutbox.id == message.id,
        NotificationOutbox.claim_token == message.claim_token,
        NotificationOutbox.sent_at.is_(None),
      )
      .values(**values)
    )
    session.commit()


def _validate_delivery(engine: Engine, message: NotificationOutbox) -> None:
  now = datetime.now(UTC)
  with Session(engine) as session:
    if message.ticket_id:
      record = session.exec(
        select(Ticket, Event, Transaction)
        .join(Event, Ticket.event_id == Event.id)
        .join(Transaction, Ticket.transaction_id == Transaction.id)
        .where(Ticket.id == uuid.UUID(message.ticket_id))
      ).first()
      if record is None:
        raise DeliveryError("The ticket is no longer available for delivery", retryable=False)
      ticket, event, transaction = record
      if (
        ticket.revoked
        or ticket.alread_used
        or ticket.checked_in_at is not None
        or not event.is_active
        or as_utc(event.end_date) <= now
        or transaction.transaction_status != TransactionStatusEnum.SUCCESSFUL
      ):
        raise DeliveryError("The ticket is no longer available for delivery", retryable=False)
      if message.to_email.lower() != (ticket.attendee_email or "").lower():
        raise DeliveryError("The ticket recipient has changed", retryable=False)
      if message.context.get("delivery_version", 0) != ticket.delivery_version:
        raise DeliveryError("The ticket delivery details have changed", retryable=False)
    if message.template_name == "order_confirmation.html":
      try:
        transaction_id = uuid.UUID(message.context.get("transaction_id", ""))
      except (ValueError, TypeError, AttributeError) as exc:
        raise DeliveryError("The booking is unavailable for delivery", retryable=False) from exc
      transaction = session.get(Transaction, transaction_id)
      if transaction is None or transaction.transaction_status != TransactionStatusEnum.SUCCESSFUL:
        raise DeliveryError("The booking is unavailable for delivery", retryable=False)
      if message.to_email.lower() != transaction.buyer_email.lower():
        raise DeliveryError("The booking recipient does not match its buyer", retryable=False)
    if message.template_name in {"password_reset.html", "password_setup.html"}:
      url = message.context.get("reset_url") or message.context.get("password_setup_link", "")
      token = parse_qs(urlsplit(url).query).get("token", [""])[0]
      user = session.exec(select(User).where(User.email == message.to_email)).first()
      if (
        not token
        or user is None
        or user.is_disabled
        or not user.password_setup_token
        or user.password_setup_token_expires_at is None
        or as_utc(user.password_setup_token_expires_at) <= now
        or not hmac.compare_digest(
          user.password_setup_token, hashlib.sha256(token.encode()).hexdigest()
        )
      ):
        raise DeliveryError("The password link expired or was replaced", retryable=False)


def deliver_pending(engine: Engine, limit: int = 20) -> dict[str, int]:
  """Send committed work only; safe for multiple processes and explicit drains."""
  result = {"processed": 0, "sent": 0, "failed": 0}
  if not settings.emails_enabled:
    return result
  now = datetime.now(UTC)
  with Session(engine) as session:
    # A process can crash on its final attempt. Finish those expired leases
    # explicitly so they remain visible as failures rather than stranded work.
    session.exec(
      update(NotificationOutbox)
      .where(
        NotificationOutbox.sent_at.is_(None),
        NotificationOutbox.failed_at.is_(None),
        NotificationOutbox.attempts >= MAX_ATTEMPTS,
        or_(
          NotificationOutbox.claimed_at.is_(None),
          NotificationOutbox.claimed_at <= now - CLAIM_LEASE,
        ),
      )
      .values(
        failed_at=now,
        claimed_at=None,
        claim_token=None,
        last_error="Notification retry limit reached",
      )
    )
    session.commit()
  with httpx.Client() as client:
    for _ in range(min(max(limit, 1), 100)):
      message = _claim_next(engine)
      if message is None:
        break
      error, receipt = None, None
      try:
        _validate_delivery(engine, message)
        rendered = render_email(message.template_name, message.context, message.ticket_id)
        receipt = send_message(
          message_id=str(message.id),
          to_email=message.to_email,
          subject=message.subject,
          rendered=rendered,
          client=client,
        )
      except DeliveryError as exc:
        error = exc
      except (ValueError, TypeError, KeyError, TemplateError):
        error = DeliveryError("Notification content is invalid", retryable=False)
      except Exception:
        # A template or infrastructure error must not strand the claim or leak
        # reset links, credentials, provider bodies or recipient data to logs.
        error = DeliveryError("Notification processing failed", retryable=True)
        logger.warning("Notification %s processing failed", message.id)
      _finish(engine, message, error, receipt)
      result["processed"] += 1
      result["sent" if error is None else "failed"] += 1
  return result
