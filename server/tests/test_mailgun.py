"""Provider requests stay mocked; database checks use disposable PostgreSQL only."""

import uuid
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from pydantic import SecretStr
from sqlmodel import Session, select

from app.core.config import settings
from app.model import NotificationOutbox
from app.services import notifications
from app.services.emails import rendering
from app.services.emails.mailgun import DeliveryError, send_message
from app.services.emails.rendering import RenderedEmail, render_email


@pytest.fixture
def mailgun_config(monkeypatch):
  monkeypatch.setattr(settings, "MAILGUN_API_KEY", SecretStr("key-fixture-only"))
  monkeypatch.setattr(settings, "MAILGUN_SANDBOX_DOMAIN", "sandbox.example.com")
  monkeypatch.setattr(settings, "MAILGUN_BASE_URL", "https://api.mailgun.net")
  monkeypatch.setattr(settings, "EMAILS_FROM_EMAIL", "postmaster@sandbox.example.com")
  monkeypatch.setattr(settings, "EMAILS_FROM_NAME", "Sunsowt")


def test_mailgun_acceptance_has_private_inline_ticket_and_bounded_request(mailgun_config):
  def accept(request):
    body = request.read()
    assert request.url == "https://api.mailgun.net/v3/sandbox.example.com/messages"
    assert request.headers["authorization"].startswith("Basic ")
    assert b'name="inline"' in body and b'name="attachment"' in body
    assert b"Content-Type: image/png" in body
    assert b'name="o:tracking"' in body and b"\r\nno\r\n" in body
    assert request.extensions["timeout"]["connect"] == 5
    return httpx.Response(200, json={"id": "<fixture@messages.mailgun.org>", "message": "Queued"})

  rendered = RenderedEmail("<p>Your ticket</p>", "Your ticket", ("ticket.png", b"PNG", "image/png"))
  with httpx.Client(transport=httpx.MockTransport(accept)) as client:
    assert (
      send_message(
        message_id="fixture",
        to_email="guest@example.com",
        subject="Your ticket",
        rendered=rendered,
        client=client,
      )
      == "<fixture@messages.mailgun.org>"
    )


@pytest.mark.parametrize("status,retryable", [(429, True), (503, True), (403, False), (400, False)])
def test_mailgun_errors_are_classified_without_persisting_private_responses(
  mailgun_config,
  status,
  retryable,
):
  transport = httpx.MockTransport(
    lambda _: httpx.Response(status, text="private-reset-link-secret")
  )
  with httpx.Client(transport=transport) as client, pytest.raises(DeliveryError) as result:
    send_message(
      message_id="fixture",
      to_email="guest@example.com",
      subject="Reset password",
      rendered=RenderedEmail("<p>private</p>", "private"),
      client=client,
    )
  assert result.value.retryable is retryable
  assert "private-reset-link-secret" not in str(result.value)


def test_rendering_escapes_user_text_and_preserves_reset_link():
  rendered = render_email(
    "password_reset.html",
    {
      "firstname": '<img src="x" onerror="alert(1)">',
      "reset_url": "https://sunsowt.example/auth/password-reset?token=private&from=email",
    },
  )
  assert '<img src="x" onerror=' not in rendered.html
  assert "&lt;img" in rendered.html
  assert "token=private&amp;from=email" in rendered.html
  assert "token=private&from=email" in rendered.text
  assert "{firstname}" not in rendered.html and "```" not in rendered.html
  with pytest.raises(ValueError):
    render_email("../../core/config.py", {})
  with pytest.raises(ValueError):
    render_email("password_reset.html", {"reset_url": "javascript:alert(1)"})


def test_reissued_ticket_is_a_private_local_attachment(monkeypatch):
  ticket_id = str(uuid.uuid4())
  generated = []
  original = rendering.ticket_qr_image

  def make_shared_qr(identifier, delivery_version=0):
    generated.append((identifier, delivery_version))
    return original(identifier, delivery_version=delivery_version)

  monkeypatch.setattr(rendering, "ticket_qr_image", make_shared_qr)
  rendered = render_email(
    "reissued_ticket.html",
    {
      "firstname": "Guest",
      "event_name": "After Dark",
      "event_date": "30 November",
      "delivery_version": 3,
    },
    ticket_id,
  )
  assert rendered.qr_attachment[1].startswith(b"\x89PNG\r\n")
  assert generated == [(uuid.UUID(ticket_id), 3)]
  assert f"cid:sunsowt-ticket-{ticket_id}.png" in rendered.html
  assert "existing entry code is active again" in rendered.text


@pytest.mark.parametrize("template", sorted(rendering.TEMPLATES))
def test_all_email_templates_render_without_markdown_artifacts(template):
  rendered = render_email(
    template,
    {
      "firstname": "Guest",
      "lastname": "Fixture",
      "event_name": "After Dark",
      "event_title": "After Dark",
      "event_description": "Music and dancing",
      "event_date": "01 December 2026",
      "event_time": "22:00 WAT",
      "event_location": "Lagos",
      "event_image": "https://example.com/event.jpg",
      "purchase_date": "01/12/2026",
      "ticket_class": "general",
      "reset_url": "https://example.com/auth/password-reset?token=fixture",
      "password_setup_link": "https://example.com/auth/password-setup?token=fixture",
    },
    str(uuid.uuid4()) if template in {"ticket_purchase.html", "reissued_ticket.html"} else None,
  )
  assert "```" not in rendered.html
  assert "{{" not in rendered.html
  assert rendered.text.strip()


def test_new_and_resent_ticket_emails_share_lagos_time():
  from app.api.lib.helpers import generate_ticket_context
  from app.model import Event, Ticket
  from app.services.payments import _ticket_email_context

  start = datetime(2026, 12, 1, 23, 30, tzinfo=UTC)
  event = Event(
    title="After Dark",
    description="Music",
    image_path="https://example.com/event.jpg",
    start_date=start,
    location="Lagos",
  )
  ticket = Ticket(ticket_type="general", attendee_firstname="Guest")
  original = _ticket_email_context(event, ticket, start)
  resent = generate_ticket_context(
    event.image_path,
    event.title,
    event.description,
    start,
    start,
    event.location,
    "Guest",
    None,
    "general",
    start,
  )
  assert original == resent
  assert original["event_time"] == "00:30 WAT"
  assert original["event_date"] == "02 December 2026"


def test_invalid_legacy_recipient_does_not_break_business_queue(mailgun_config):
  class QueueSession:
    def __init__(self):
      self.info = {}
      self.messages = []

    def add(self, message):
      self.messages.append(message)

  session = QueueSession()
  message = notifications.queue_email(
    session,
    to_email="legacy-invalid-address",
    subject="Ticket revoked",
    template_name="revoked_ticket.html",
    context={},
  )
  assert session.messages == [message]

  def must_not_contact_provider(request):
    pytest.fail("An invalid recipient must be rejected locally")

  with httpx.Client(transport=httpx.MockTransport(must_not_contact_provider)) as client:
    with pytest.raises(DeliveryError) as result:
      send_message(
        message_id=str(message.id),
        to_email=message.to_email,
        subject=message.subject,
        rendered=RenderedEmail("<p>Revoked</p>", "Revoked"),
        client=client,
      )
  assert result.value.retryable is False


def test_outbox_only_claims_committed_work_and_finalizes_acceptance(
  db_engine, mailgun_config, monkeypatch
):
  with Session(db_engine) as session:
    queued = notifications.queue_email(
      session,
      to_email="guest@example.com",
      subject="Welcome",
      template_name="account_creation.html",
      context={"first_name": "Guest", "last_name": "Fixture"},
    )
    session.flush()
    assert notifications._claim_next(db_engine) is None
    session.commit()
    message_id = queued.id
  monkeypatch.setattr(notifications, "send_message", lambda **_: "<accepted@fixture>")
  assert notifications.deliver_pending(db_engine) == {"processed": 1, "sent": 1, "failed": 0}
  with Session(db_engine) as session:
    sent = session.get(NotificationOutbox, message_id)
    assert sent.sent_at and sent.provider_message_id == "<accepted@fixture>"
    assert sent.attempts == 1 and sent.context == {} and sent.claim_token is None


def test_outbox_claim_cannot_be_reused_until_lease_expires(db_engine, mailgun_config):
  with Session(db_engine) as session:
    notifications.queue_email(
      session,
      to_email="guest@example.com",
      subject="Welcome",
      template_name="account_creation.html",
      context={},
    )
    session.commit()
  first = notifications._claim_next(db_engine)
  assert first and notifications._claim_next(db_engine) is None
  with Session(db_engine) as session:
    stored = session.get(NotificationOutbox, first.id)
    stored.claimed_at = datetime.now(UTC) - notifications.CLAIM_LEASE - timedelta(seconds=1)
    session.add(stored)
    session.commit()
  second = notifications._claim_next(db_engine)
  assert second.id == first.id and second.claim_token != first.claim_token
  notifications._finish(db_engine, first, None, "stale-claim")
  with Session(db_engine) as session:
    assert session.get(NotificationOutbox, first.id).sent_at is None


def test_outbox_transient_failure_waits_then_stops_at_retry_limit(
  db_engine, mailgun_config, monkeypatch
):
  with Session(db_engine) as session:
    notifications.queue_email(
      session,
      to_email="guest@example.com",
      subject="Welcome",
      template_name="account_creation.html",
      context={},
    )
    session.commit()

  def unavailable(**kwargs):
    raise DeliveryError("Mailgun temporarily unavailable (HTTP 503)", retryable=True)

  monkeypatch.setattr(notifications, "send_message", unavailable)
  assert notifications.deliver_pending(db_engine)["failed"] == 1
  assert notifications.deliver_pending(db_engine)["processed"] == 0
  with Session(db_engine) as session:
    message = session.exec(select(NotificationOutbox)).one()
    assert message.failed_at is None and message.attempts == 1
    message.attempts = notifications.MAX_ATTEMPTS - 1
    message.available_at = datetime.now(UTC) - timedelta(seconds=1)
    session.add(message)
    session.commit()
  notifications.deliver_pending(db_engine)
  with Session(db_engine) as session:
    message = session.exec(select(NotificationOutbox)).one()
    assert message.failed_at and message.attempts == notifications.MAX_ATTEMPTS
