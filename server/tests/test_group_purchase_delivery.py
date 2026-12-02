"""Checkout snapshots and per-recipient mail; no database or provider required."""

import uuid
from datetime import UTC, datetime, timedelta

import pytest

from app.core.config import settings
from app.model import (
  BuyEventTicketIn,
  Event,
  NotificationOutbox,
  Ticket,
  Transaction,
  TransactionStatusEnum,
  User,
)
from app.services import notifications, payments
from app.services.emails.mailgun import DeliveryError
from app.services.emails.rendering import render_email


def checkout(**overrides):
  values = dict(event_id=uuid.uuid4(), firstname="Buyer", lastname="Person", email="buyer@example.com", count=2, type="regular")
  values.update(overrides)
  return BuyEventTicketIn(**values)


def test_optional_attendees_keep_unknown_passes_with_buyer_without_misnaming_guests():
  buyer = User(email="buyer@example.com", firstname="Actual", lastname="Buyer")
  payload = checkout(count=3, delivery_mode="individual", attendees=[{}, {"email": "guest@example.com"}, {"email": "named@example.com", "firstname": "Sam"}])
  email, attendees = payments._checkout_attendees(payload, buyer)
  assert email == "buyer@example.com"
  assert attendees == [
    {"firstname": "Actual", "lastname": "Buyer", "email": "buyer@example.com"},
    {"firstname": None, "lastname": None, "email": "guest@example.com"},
    {"firstname": "Sam", "lastname": None, "email": "named@example.com"},
  ]


def test_legacy_email_lists_still_distribute_to_each_supplied_address():
  _, attendees = payments._checkout_attendees(checkout(email=["buyer@example.com", "guest@example.com"]), None)
  assert [attendee["email"] for attendee in attendees] == ["buyer@example.com", "guest@example.com"]
  assert attendees[1]["firstname"] is None


def purchase_records(emails, *, guest=False):
  now = datetime.now(UTC)
  event = Event(title="After Dark", description="Music", image_path="https://example.com/event.jpg", start_date=now + timedelta(days=1), end_date=now + timedelta(days=2), location="Lagos", is_active=True)
  transaction = Transaction(user_id=None if guest else uuid.uuid4(), event_id=event.id, buyer_email="buyer@example.com", buyer_firstname="Buyer", ticket_type="regular", ticket_count=len(emails), total_price=5000 * len(emails), transaction_reference="group-booking", transaction_status=TransactionStatusEnum.SUCCESSFUL)
  tickets = [Ticket(event_id=event.id, transaction_id=transaction.id, attendee_email=email, ticket_type="regular", sequence_number=index) for index, email in enumerate(emails, start=1)]
  return event, transaction, tickets, now


@pytest.mark.parametrize("emails,templates", [
  (["buyer@example.com"] * 20, ["order_confirmation.html"]),
  (["buyer@example.com", "guest@example.com", "buyer@example.com"], ["order_confirmation.html", "ticket_purchase.html"]),
  (["guest@example.com"], ["order_confirmation.html", "ticket_purchase.html"]),
  (["buyer@example.com"], ["ticket_purchase.html"]),
])
def test_one_booking_receipt_and_individual_guest_passes(monkeypatch, emails, templates):
  queued = []
  monkeypatch.setattr(payments, "queue_email", lambda *args, **kwargs: queued.append(kwargs))
  event, transaction, tickets, now = purchase_records(emails)
  payments._queue_purchase_notifications(None, transaction, event, tickets, now)
  assert [message["template_name"] for message in queued] == templates
  if len(emails) > 1:
    assert queued[0]["to_email"] == transaction.buyer_email
    assert queued[0]["context"]["ticket_count"] == len(emails)
    assert queued[0]["context"]["manage_url"].endswith(f"/account/orders/{transaction.id}")
  for message in queued:
    if message["template_name"] == "ticket_purchase.html":
      assert message["context"]["delivery_version"] == 0
      assert "/tickets/claim#token=" in message["context"]["ticket_url"]


def test_guest_group_receipt_has_private_pass_links_without_verification_secret(monkeypatch):
  queued = []
  monkeypatch.setattr(payments, "queue_email", lambda *args, **kwargs: queued.append(kwargs))
  event, transaction, tickets, now = purchase_records(["buyer@example.com"] * 2, guest=True)
  payments._queue_purchase_notifications(None, transaction, event, tickets, now)
  context = queued[0]["context"]
  rendered = render_email("order_confirmation.html", context)
  assert not context["manage_url"]
  assert len(context["held_tickets"]) == 2
  assert "verification_token" not in rendered.html
  assert "/account/orders/" not in rendered.html
  assert "Open ticket 1" in rendered.text
  assert rendered.qr_attachment is None


def test_ticket_render_preserves_signed_claim_link_and_rejects_unsafe_link():
  event, _, tickets, now = purchase_records(["guest@example.com"])
  context = payments._ticket_email_context(event, tickets[0], now)
  context["ticket_url"] = f"{settings.FRONTEND_HOST}/tickets/claim#token=fixture"
  rendered = render_email("ticket_purchase.html", context, str(tickets[0].id))
  assert context["ticket_url"] in rendered.text
  assert rendered.qr_attachment is not None
  with pytest.raises(ValueError, match="Invalid notification link"):
    render_email("ticket_purchase.html", {**context, "ticket_url": "javascript:alert(1)"}, str(tickets[0].id))


@pytest.mark.parametrize("revision", [-1, "1", False])
def test_ticket_email_rejects_invalid_delivery_revision(revision):
  with pytest.raises(ValueError, match="Invalid ticket delivery revision"):
    render_email("ticket_purchase.html", {"delivery_version": revision}, str(uuid.uuid4()))


class DeliverySession:
  def __init__(self, record):
    self.record = record

  def __enter__(self):
    return self

  def __exit__(self, *args):
    pass

  def exec(self, statement):
    return self

  def first(self):
    return self.record

  def get(self, model, identifier):
    return self.record


@pytest.mark.parametrize("changed", ["recipient", "revision"])
def test_outbox_rejects_stale_recipient_even_after_changing_back(monkeypatch, changed):
  event, transaction, tickets, _ = purchase_records(["guest@example.com"])
  ticket = tickets[0]
  message = NotificationOutbox(to_email=ticket.attendee_email, template_name="ticket_purchase.html", ticket_id=str(ticket.id), context={"delivery_version": 0})
  if changed == "recipient":
    ticket.attendee_email = "replacement@example.com"
  else:
    ticket.delivery_version = 2
  monkeypatch.setattr(notifications, "Session", lambda _: DeliverySession((ticket, event, transaction)))
  with pytest.raises(DeliveryError) as error:
    notifications._validate_delivery(None, message)
  assert error.value.retryable is False


@pytest.mark.parametrize("changed", ["buyer", "payment"])
def test_order_confirmation_requires_current_successful_buyer(monkeypatch, changed):
  _, transaction, _, _ = purchase_records(["buyer@example.com"] * 2)
  message = NotificationOutbox(to_email=transaction.buyer_email, template_name="order_confirmation.html", context={"transaction_id": str(transaction.id)})
  if changed == "buyer":
    message.to_email = "someone@example.com"
  else:
    transaction.transaction_status = TransactionStatusEnum.FAILED
  monkeypatch.setattr(notifications, "Session", lambda _: DeliverySession(transaction))
  with pytest.raises(DeliveryError) as error:
    notifications._validate_delivery(None, message)
  assert error.value.retryable is False
