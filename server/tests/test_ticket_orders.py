"""Purchase grouping and recipient invitation security, without external services."""

import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import parse_qs, urlsplit

import jwt
import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.core.config import settings
from app.core.security import ALGORITHM, create_access_token
from app.model import (
  AttendeeIn,
  BuyEventTicketIn,
  Event,
  Ticket,
  Transaction,
  TransactionStatusEnum,
  User,
)
from app.services import orders
from app.services.ticket_delivery import decode_ticket_claim, recipient_ticket_url, ticket_view
from app.services.tickets import ticket_qr_signature, validate_ticket_qr


@pytest.fixture
def purchase():
  buyer = User(
    firstname="Buyer",
    lastname="Person",
    username="buyer",
    email="buyer@example.com",
    hashed_password="unused",
  )
  guest = User(
    firstname="Guest",
    lastname="Person",
    username="guest",
    email="guest@example.com",
    hashed_password="unused",
  )
  event = Event(
    event_type=uuid.uuid4(),
    image_path="https://example.com/event.jpg",
    title="Night out",
    description="Music",
    location="Lagos",
    start_date=datetime.now(UTC) + timedelta(days=1),
    end_date=datetime.now(UTC) + timedelta(days=2),
    ticket_count=100,
    is_active=True,
  )
  transaction = Transaction(
    user_id=buyer.id,
    event_id=event.id,
    buyer_firstname=buyer.firstname,
    buyer_lastname=buyer.lastname,
    buyer_email=buyer.email,
    ticket_type_id=uuid.uuid4(),
    ticket_type="VIP",
    unit_price=5000,
    total_price=100000,
    ticket_count=20,
    transaction_reference="private-reference",
    transaction_status=TransactionStatusEnum.SUCCESSFUL,
  )
  tickets = [
    Ticket(
      event_id=event.id,
      transaction_id=transaction.id,
      ticket_type_id=transaction.ticket_type_id,
      ticket_type="VIP",
      user_id=buyer.id,
      attendee_email=buyer.email,
      sequence_number=index + 1,
    )
    for index in range(20)
  ]
  return buyer, guest, event, transaction, tickets


def token_for(ticket, event):
  return parse_qs(urlsplit(recipient_ticket_url(ticket, event)).fragment)["token"][0]


def test_checkout_normalizes_optional_guests_and_checks_quantity():
  fields = dict(
    event_id=uuid.uuid4(),
    firstname="Buyer",
    lastname="Person",
    email="BUYER@example.com",
    count=2,
    type="VIP",
    delivery_mode="individual",
  )
  payload = BuyEventTicketIn(
    **fields, attendees=[{"email": " GUEST@example.com "}, {"email": " ", "firstname": " "}]
  )
  assert payload.attendees[0].email == "guest@example.com"
  assert payload.attendees[1].email is None
  assert payload.attendees[1].firstname is None
  assert AttendeeIn(email=None, firstname=None, lastname=None).email is None
  with pytest.raises(ValidationError):
    BuyEventTicketIn(**fields, attendees=[{"email": "guest@example.com"}])


def test_group_summary_has_twenty_passes_and_guest_views_hide_financials(purchase):
  buyer, guest, event, transaction, tickets = purchase
  tickets[1].attendee_email = guest.email
  tickets[1].recipient_user_id = guest.id
  summary = orders.order_summary(transaction, event, tickets, buyer)
  assert summary.ticket_count == 20
  assert summary.assigned_count == summary.claimed_count == 1
  assert summary.total_price == 100000
  received = orders.order_summary(transaction, event, [tickets[1]], guest)
  assert received.ticket_count == 1
  assert received.total_price is None and received.transaction_reference is None
  view = ticket_view(tickets[1], event, transaction, guest.id)
  assert view.total_price is None and view.transaction_reference is None
  assert not view.can_assign
  assert ticket_view(tickets[0], event, transaction, buyer.id).can_assign


def test_claim_url_is_signed_scoped_and_limited_to_event_end(purchase):
  _, guest, event, _, tickets = purchase
  ticket = tickets[0]
  ticket.attendee_email = guest.email
  ticket.delivery_version = 2
  url = urlsplit(recipient_ticket_url(ticket, event))
  assert url.query == "" and url.path == "/tickets/claim"
  claims = decode_ticket_claim(token_for(ticket, event))
  assert claims["ticket_id"] == ticket.id
  assert claims["email"] == guest.email and claims["ver"] == 2
  assert claims["exp"] <= event.end_date.timestamp()
  access_token = create_access_token({"sub": str(ticket.id), "ver": 2, "email": guest.email})
  with pytest.raises(HTTPException):
    decode_ticket_claim(access_token)


@pytest.mark.parametrize(
  "claim,value", [("ver", True), ("exp", float("nan")), ("iat", float("-inf"))]
)
def test_invalid_claim_types_are_rejected(purchase, claim, value):
  _, _, event, _, tickets = purchase
  payload = jwt.decode(token_for(tickets[0], event), settings.SECRET_KEY, algorithms=[ALGORITHM])
  payload[claim] = value
  with pytest.raises(HTTPException) as error:
    decode_ticket_claim(jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM))
  assert error.value.status_code == 400


class MemorySession:
  def __init__(self, ticket, event):
    self.ticket, self.event = ticket, event
    self.commits = 0

  def get(self, model, record_id):
    return self.event if model is Event else self.ticket

  def add(self, value):
    pass

  def commit(self):
    self.commits += 1


def prepare_claim(monkeypatch, purchase):
  buyer, guest, event, transaction, tickets = purchase
  ticket = tickets[0]
  ticket.attendee_email = guest.email
  session = MemorySession(ticket, event)
  monkeypatch.setattr(orders, "_lock_transaction", lambda *_: transaction)
  monkeypatch.setattr(orders, "_lock_ticket", lambda *_: ticket)
  return buyer, guest, event, transaction, ticket, session


def test_claim_requires_current_invitation_and_matching_email_then_is_idempotent(
  monkeypatch, purchase
):
  buyer, guest, event, _, ticket, session = prepare_claim(monkeypatch, purchase)
  token = token_for(ticket, event)
  with pytest.raises(HTTPException) as error:
    orders.claim_ticket(session, buyer, token)
  assert error.value.status_code == 403 and ticket.recipient_user_id is None
  ticket.delivery_version += 1
  with pytest.raises(HTTPException) as error:
    orders.claim_ticket(session, guest, token)
  assert error.value.status_code == 409
  new_token = token_for(ticket, event)
  assert orders.claim_ticket(session, guest, new_token).recipient_claimed
  assert ticket.user_id == buyer.id and ticket.recipient_user_id == guest.id
  assert orders.claim_ticket(session, guest, new_token).ticket_id == ticket.id
  assert session.commits == 1


def test_recipient_changes_invalidate_old_links_queue_one_email_and_block_claimed_pass(
  monkeypatch, purchase
):
  buyer, guest, event, transaction, ticket, session = prepare_claim(monkeypatch, purchase)
  queued = []
  monkeypatch.setattr(orders, "ensure_notifications_configured", lambda: None)
  monkeypatch.setattr(orders, "queue_email", lambda *args, **kwargs: queued.append(kwargs))
  # Returning an unclaimed pass to the buyer replaces its guest invitation.
  view = orders.assign_recipient(session, buyer, transaction.id, ticket.id, AttendeeIn())
  assert view.attendee_email == buyer.email and ticket.delivery_version == 1
  assert len(queued) == 1 and queued[0]["to_email"] == buyer.email
  assert queued[0]["context"]["delivery_version"] == 1
  ticket.recipient_user_id = guest.id
  with pytest.raises(HTTPException) as error:
    orders.assign_recipient(
      session, buyer, transaction.id, ticket.id, AttendeeIn(email="other@example.com")
    )
  assert error.value.status_code == 409 and len(queued) == 1


@pytest.mark.parametrize("invalid_signature", [None, "", "0" * 64, "é" * 64])
def test_revised_qr_cannot_be_reconstructed_by_guessing_the_next_revision(invalid_signature):
  ticket_id = uuid.uuid4()
  with pytest.raises(HTTPException) as error:
    validate_ticket_qr(ticket_id, 1, invalid_signature)
  assert error.value.status_code == 409
  validate_ticket_qr(ticket_id, 1, ticket_qr_signature(ticket_id, 1))
  validate_ticket_qr(ticket_id, 0, None)
  with pytest.raises(HTTPException):
    validate_ticket_qr(ticket_id, 2, ticket_qr_signature(ticket_id, 1))


def test_replaced_qr_is_rejected_during_preview_and_admission(
  client, session, seed_event, user, admin_headers
):
  from tests.test_auth_users import _paid_ticket

  ticket = _paid_ticket(session, seed_event, user)
  ticket.delivery_version = 1
  session.add(ticket)
  session.commit()
  preview = f"/api/v1/admin/tickets/{ticket.id}"
  confirm = f"/api/v1/admin/verify-ticket/{ticket.id}"
  assert client.get(f"{preview}?version=0", headers=admin_headers).status_code == 409
  assert client.post(f"{confirm}?version=0", headers=admin_headers).status_code == 409
  assert client.get(f"{preview}?version=1", headers=admin_headers).status_code == 409
  signature = ticket_qr_signature(ticket.id, 1)
  assert (
    client.get(f"{preview}?version=1&sig={signature}", headers=admin_headers).status_code == 200
  )
  assert (
    client.post(f"{confirm}?version=1&sig={signature}", headers=admin_headers).status_code == 200
  )


def test_group_pagination_and_received_pass_privacy(
  client, session, seed_event, user, admin, user_headers, admin_headers
):
  from tests.test_auth_users import _paid_ticket

  ticket = _paid_ticket(session, seed_event, user)
  transaction = session.get(Transaction, ticket.transaction_id)
  session.add(
    Ticket(
      event_id=ticket.event_id,
      transaction_id=transaction.id,
      ticket_type_id=ticket.ticket_type_id,
      ticket_type=ticket.ticket_type,
      user_id=user.id,
      attendee_email=admin.email,
      recipient_user_id=admin.id,
      sequence_number=2,
    )
  )
  session.commit()
  buyer_page = orders.list_orders(session, user, 0, 1)
  assert buyer_page.count == 1 and len(buyer_page.orders) == 1
  assert buyer_page.orders[0].ticket_count == 2
  guest_order = orders.get_order(session, admin, transaction.id)
  assert guest_order.ticket_count == len(guest_order.tickets) == 1
  assert guest_order.tickets[0].attendee_email == admin.email
  assert guest_order.total_price is None and guest_order.transaction_reference is None
  assert (
    client.get(f"/api/v1/users/my-tickets/{ticket.id}", headers=admin_headers).status_code == 404
  )
  received = client.get("/api/v1/users/my-tickets", headers=admin_headers).json()["tickets"]
  assert len(received) == 1 and received[0]["total_price"] is None
  received_ticket = session.get(Ticket, uuid.UUID(received[0]["ticket_id"]))
  received_ticket.alread_used = True
  session.add(received_ticket)
  session.commit()
  assert client.get("/api/v1/users/my-stats", headers=user_headers).json()["events_attended"] == 0
  assert client.get("/api/v1/users/my-stats", headers=admin_headers).json()["events_attended"] == 1


def test_atomic_admission_rejects_revision_changed_after_preview(session, seed_event, user, admin):
  from app.api.routes.admin import _change_ticket_state
  from app.model import TicketStateEnum
  from tests.test_auth_users import _paid_ticket

  ticket = _paid_ticket(session, seed_event, user)
  stale_ticket = Ticket.model_validate(ticket.model_dump())
  ticket.delivery_version = 1
  session.add(ticket)
  session.commit()
  with pytest.raises(HTTPException) as error:
    _change_ticket_state(session, stale_ticket, admin, TicketStateEnum.USED, delivery_version=0)
  assert error.value.status_code == 409
  session.refresh(ticket)
  assert ticket.alread_used is False and ticket.checked_in_at is None
