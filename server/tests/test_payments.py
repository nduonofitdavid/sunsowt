"""Payment regression tests use mocked providers; no live charges are made."""

import asyncio
import hashlib
import hmac
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from sqlmodel import Session, select

from app.core.config import settings
from app.model import (
  BuyEventTicketIn,
  Event,
  EventType,
  NotificationOutbox,
  Ticket,
  TicketHistory,
  TicketPrice,
  TicketType,
  Transaction,
  TransactionStatusEnum,
  User,
)
from app.services import payments


@pytest.fixture(autouse=True)
def payment_configuration(monkeypatch):
  monkeypatch.setattr(settings, "PAYSTACK_SECRET_KEY", "sk_test_regression")


def payload_for(event, **overrides):
  values = {
    "event_id": event.id,
    "firstname": "Test",
    "lastname": "Attendee",
    "email": "attendee@example.com",
    "count": 1,
    "type": "regular",
  }
  values.update(overrides)
  return BuyEventTicketIn(**values)


def verified(transaction, **overrides):
  values = {
    "reference": transaction.transaction_reference,
    "status": "success",
    "amount": transaction.total_price * 100,
    "currency": "NGN",
  }
  values.update(overrides)
  return values


def seed_payment_event(session, capacity=10):
  creator = session.exec(select(User).where(User.is_admin.is_(True))).first()
  if creator is None:
    creator = User(
      firstname="Event",
      lastname="Creator",
      username="payment_event_creator",
      email="creator@example.com",
      hashed_password="synthetic-test-hash",
      is_admin=True,
    )
    session.add(creator)
    session.flush()
  event_type = EventType(name="party")
  ticket_type = TicketType(name="regular", title="Regular")
  session.add(event_type)
  session.add(ticket_type)
  session.flush()
  event = Event(
    event_type=event_type.id,
    image_path="https://example.com/event.jpg",
    title="Test event",
    description="A test event",
    location="Lagos",
    start_date=datetime.now(UTC) + timedelta(days=1),
    end_date=datetime.now(UTC) + timedelta(days=2),
    ticket_count=capacity,
    created_by=creator.id,
    is_active=True,
  )
  session.add(event)
  session.flush()
  session.add(
    TicketPrice(
      event_id=event.id,
      ticket_type_id=ticket_type.id,
      ticket_type_name=ticket_type.name,
      price=5000,
    )
  )
  session.commit()
  session.refresh(event)
  return event


def test_multiple_tickets_single_email_are_issued_once(session, monkeypatch):
  event = seed_payment_event(session)
  queued = []
  monkeypatch.setattr(payments, "queue_email", lambda *args, **kwargs: queued.append(kwargs))
  transaction, guest_token = payments.reserve_tickets(session, payload_for(event, count=3), None)
  reference = transaction.transaction_reference
  data = verified(transaction, metadata={"attendee": {"email": "attacker@example.com"}})
  payments.require_transaction_access(transaction, None, guest_token)
  payments.reconcile_payment(session, reference, data)
  payments.reconcile_payment(session, reference, data)
  tickets = session.exec(select(Ticket).order_by(Ticket.sequence_number)).all()
  assert len(tickets) == 3
  assert [ticket.sequence_number for ticket in tickets] == [1, 2, 3]
  assert {ticket.attendee_email for ticket in tickets} == {"attendee@example.com"}
  assert all(ticket.user_id is None for ticket in tickets)
  assert len(session.exec(select(TicketHistory)).all()) == 3
  assert len(queued) == 1
  assert queued[0]["template_name"] == "order_confirmation.html"
  assert (
    session.exec(select(Transaction)).one().transaction_status == TransactionStatusEnum.SUCCESSFUL
  )


def test_guest_access_requires_secret_even_for_matching_account_email(session, user):
  event = seed_payment_event(session)
  transaction, token = payments.reserve_tickets(session, payload_for(event, email=user.email), None)
  assert transaction.user_id is None
  assert transaction.verification_token_hash != token
  for supplied_user, supplied_token in [(None, None), (user, None), (None, "wrong")]:
    with pytest.raises(HTTPException) as error:
      payments.require_transaction_access(transaction, supplied_user, supplied_token)
    assert error.value.status_code == 403
  payments.require_transaction_access(transaction, None, token)


def test_authenticated_purchase_belongs_to_buyer_not_attendee(session, user):
  event = seed_payment_event(session)
  transaction, token = payments.reserve_tickets(session, payload_for(event), user)
  assert token is None
  assert transaction.user_id == user.id
  assert transaction.buyer_email == user.email
  payments.require_transaction_access(transaction, user, None)
  payments.reconcile_payment(session, transaction.transaction_reference, verified(transaction))
  assert session.exec(select(Ticket)).one().user_id == user.id


@pytest.mark.parametrize(
  "changes",
  [
    {"amount": 1},
    {"amount": 500000.0},
    {"currency": "USD"},
    {"reference": "different"},
  ],
)
def test_mismatched_verified_payment_never_issues_tickets(session, changes):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  result = payments.reconcile_payment(
    session, transaction.transaction_reference, verified(transaction, **changes)
  )
  assert result.transaction_status == TransactionStatusEnum.REVIEW_REQUIRED
  assert session.exec(select(Ticket)).all() == []


def test_reservations_prevent_overselling_and_expire(session):
  event = seed_payment_event(session, capacity=1)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  with pytest.raises(HTTPException) as error:
    payments.reserve_tickets(session, payload_for(event), None)
  assert error.value.status_code == 409
  transaction = session.get(Transaction, transaction.id)
  transaction.reservation_expires_at = datetime.now(UTC) - timedelta(minutes=1)
  session.add(transaction)
  session.commit()
  replacement, _ = payments.reserve_tickets(session, payload_for(event), None)
  assert replacement.id != transaction.id
  result = payments.reconcile_payment(
    session, transaction.transaction_reference, verified(transaction)
  )
  assert result.transaction_status == TransactionStatusEnum.REVIEW_REQUIRED
  assert session.exec(select(Ticket)).all() == []


def test_initialization_failure_does_not_overwrite_completed_payment(session):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  payments.reconcile_payment(session, transaction.transaction_reference, verified(transaction))
  payments.fail_initialization(session, transaction.id)
  session.refresh(transaction)
  assert transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL


def test_pending_provider_response_does_not_revive_failed_reservation(session):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  payments.fail_initialization(session, transaction.id)
  result = payments.reconcile_payment(
    session, transaction.transaction_reference, verified(transaction, status="pending")
  )
  assert result.transaction_status == TransactionStatusEnum.FAILED
  assert payments.occupied_capacity(session, event.id, datetime.now(UTC)) == 0


def test_ticket_and_outbox_failures_roll_back_together(session, monkeypatch):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event, count=2), None)
  reference = transaction.transaction_reference
  data = verified(transaction)

  def fail_queue(*args, **kwargs):
    raise RuntimeError("Outbox storage failed")

  monkeypatch.setattr(payments, "queue_email", fail_queue)
  with pytest.raises(RuntimeError, match="Outbox storage failed"):
    payments.reconcile_payment(session, reference, data)
  session.rollback()
  assert session.exec(select(Ticket)).all() == []
  assert session.exec(select(TicketHistory)).all() == []
  assert (
    payments.find_transaction(session, reference).transaction_status
    == TransactionStatusEnum.ONGOING
  )


def test_concurrent_checkouts_cannot_reserve_the_last_ticket_twice(db_engine):
  engine = db_engine
  with Session(engine) as seed_session:
    event = seed_payment_event(seed_session, capacity=1)
    payload = payload_for(event)

  def reserve():
    with Session(engine) as concurrent_session:
      try:
        payments.reserve_tickets(concurrent_session, payload, None)
        return "reserved"
      except HTTPException as error:
        return error.status_code

  with ThreadPoolExecutor(max_workers=2) as executor:
    results = list(executor.map(lambda _: reserve(), range(2)))
  assert sorted(results, key=str) == sorted(["reserved", 409], key=str)
  with Session(engine) as check_session:
    assert len(check_session.exec(select(Transaction)).all()) == 1


def test_concurrent_finalizers_issue_one_ticket_batch(db_engine):
  engine = db_engine
  with Session(engine) as seed_session:
    event = seed_payment_event(seed_session, capacity=2)
    transaction, _ = payments.reserve_tickets(seed_session, payload_for(event, count=2), None)
    reference = transaction.transaction_reference
    data = verified(transaction)

  def finalize():
    with Session(engine) as concurrent_session:
      return payments.reconcile_payment(concurrent_session, reference, data).transaction_status

  with ThreadPoolExecutor(max_workers=2) as executor:
    results = list(executor.map(lambda _: finalize(), range(2)))
  assert results == [TransactionStatusEnum.SUCCESSFUL, TransactionStatusEnum.SUCCESSFUL]
  with Session(engine) as check_session:
    assert len(check_session.exec(select(Ticket)).all()) == 2
    assert len(check_session.exec(select(TicketHistory)).all()) == 2
    assert len(check_session.exec(select(NotificationOutbox)).all()) == 1


def test_initialize_uses_integer_kobo_and_hides_attendee_metadata(session, monkeypatch):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event, count=2), None)

  async def fake_provider(method, path, **kwargs):
    assert method == "POST"
    assert path == "/transaction/initialize"
    body = kwargs["json"]
    assert body["amount"] == 1000000
    assert isinstance(body["amount"], int) and not isinstance(body["amount"], bool)
    assert body["currency"] == "NGN"
    assert body["metadata"] == {"transaction_id": str(transaction.id)}
    return {
      "authorization_url": "https://checkout.paystack.com/test",
      "reference": transaction.transaction_reference,
    }

  monkeypatch.setattr(payments, "_provider_request", fake_provider)
  assert (
    asyncio.run(payments.initialize_payment(transaction)) == "https://checkout.paystack.com/test"
  )


def test_webhook_rejects_unsigned_body_before_parsing_json(client):
  response = client.post(
    "/api/v1/payments/webhook",
    content=b"not-json",
    headers={"X-Paystack-Signature": "invalid"},
  )
  assert response.status_code == 401


def test_webhook_uses_verified_amount_not_signed_event_amount(client, session, monkeypatch):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  reference = transaction.transaction_reference

  async def fake_verify(provided_reference):
    assert provided_reference == reference
    return {"reference": reference, "status": "success", "currency": "NGN", "amount": 1}

  monkeypatch.setattr(payments, "verify_payment", fake_verify)
  body = json.dumps(
    {
      "event": "charge.success",
      "data": {
        "reference": reference,
        "amount": transaction.total_price * 100,
      },
    }
  ).encode()
  signature = hmac.new(settings.PAYSTACK_SECRET_KEY.encode(), body, hashlib.sha512).hexdigest()
  response = client.post(
    "/api/v1/payments/webhook",
    content=body,
    headers={"X-Paystack-Signature": signature},
  )
  assert response.status_code == 200
  assert session.exec(select(Ticket)).all() == []
  session.refresh(transaction)
  assert transaction.transaction_status == TransactionStatusEnum.REVIEW_REQUIRED


def test_verification_reference_is_not_public_access(client, session):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  response = client.get(f"/api/v1/payments/verify/{transaction.transaction_reference}")
  assert response.status_code == 403


def test_guest_can_reconcile_and_recover_tickets_without_webhook(client, session, monkeypatch):
  event = seed_payment_event(session)
  transaction, token = payments.reserve_tickets(session, payload_for(event, count=2), None)
  reference = transaction.transaction_reference
  data = verified(transaction)

  async def fake_verify(_reference):
    return data

  monkeypatch.setattr(payments, "verify_payment", fake_verify)
  response = client.get(
    f"/api/v1/payments/verify/{reference}", headers={"X-Verification-Token": token}
  )
  assert response.status_code == 200
  assert response.json()["status"] == "success"
  assert response.json()["transaction_id"] == str(transaction.id)
  assert len(response.json()["tickets"]) == 2


def test_duplicate_signed_webhooks_do_not_repeat_tickets_or_outbox(client, session, monkeypatch):
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event, count=2), None)
  reference = transaction.transaction_reference
  data = verified(transaction)
  verifications = []

  async def fake_verify(_reference):
    verifications.append(_reference)
    return data

  monkeypatch.setattr(payments, "verify_payment", fake_verify)
  body = json.dumps({"event": "charge.success", "data": {"reference": reference}}).encode()
  signature = hmac.new(settings.PAYSTACK_SECRET_KEY.encode(), body, hashlib.sha512).hexdigest()
  for _ in range(2):
    response = client.post(
      "/api/v1/payments/webhook",
      content=body,
      headers={"X-Paystack-Signature": signature},
    )
    assert response.status_code == 200
  assert verifications == [reference]
  assert len(session.exec(select(Ticket)).all()) == 2
  assert len(session.exec(select(NotificationOutbox)).all()) == 1


def test_initialization_outage_releases_inventory_and_returns_safe_error(
  client, session, monkeypatch
):
  event = seed_payment_event(session, capacity=1)

  async def unavailable(_transaction):
    raise payments.PaymentProviderError("secret provider diagnostic")

  monkeypatch.setattr(payments, "initialize_payment", unavailable)
  response = client.post(
    "/api/v1/payments/buy-ticket", json=payload_for(event).model_dump(mode="json")
  )
  assert response.status_code == 502
  assert "secret provider diagnostic" not in response.text
  assert payments.occupied_capacity(session, event.id, datetime.now(UTC)) == 0
  assert session.exec(select(Transaction)).one().transaction_status == TransactionStatusEnum.FAILED
