"""Record notification intent atomically; delivery is deferred to Mailgun integration.

No API action contacts an email provider or relies on Redis/ARQ workers. Stored
intents let the future delivery adapter run after the business transaction commits.
"""

import json

from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder
from sqlmodel import Session

from app.model import NotificationOutbox


def ensure_notifications_configured():
  raise HTTPException(503, "Email delivery is not available yet. Please try again later.")


def queue_email(
  session: Session,
  *,
  to_email: str,
  subject: str,
  template_name: str,
  context: dict,
  ticket_id: str | None = None,
):
  message = NotificationOutbox(
    to_email=to_email,
    subject=subject,
    template_name=template_name,
    context=json.loads(json.dumps(jsonable_encoder(context))),
    ticket_id=ticket_id,
  )
  session.add(message)
  return message
