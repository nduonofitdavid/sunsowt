"""Event deactivation retains history and commits its audit record atomically."""

import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from sqlalchemy import event as sqlalchemy_event
from sqlalchemy.exc import IntegrityError
from sqlmodel import select

from app.model import (
  AdminAction,
  BuyEventTicketIn,
  Event,
  EventRecord,
  EventType,
  Ticket,
  TicketPrice,
  TicketType,
  Transaction,
  TransactionStatusEnum,
)
from app.services.payments import reserve_tickets


def event_payload(session, event):
  event_type = session.get(EventType, event.event_type)
  prices = session.exec(select(TicketPrice).where(TicketPrice.event_id == event.id)).all()
  return {
    "event_type": event_type.name,
    "image_path": event.image_path,
    "title": event.title,
    "description": event.description,
    "location": event.location,
    "start_date": event.start_date.isoformat(),
    "end_date": event.end_date.isoformat(),
    "ticket_count": event.ticket_count,
    "is_active": event.is_active,
    "is_featured_event": event.is_featured_event,
    "prices": [
      {"ticket_type_id": str(price.ticket_type_id), "price": price.price} for price in prices
    ],
  }


@pytest.fixture
def purchased_ticket(session, seed_event, user):
  price = session.exec(select(TicketPrice).where(TicketPrice.event_id == seed_event.id)).one()
  transaction = Transaction(
    user_id=user.id,
    event_id=seed_event.id,
    buyer_firstname=user.firstname,
    buyer_lastname=user.lastname,
    buyer_email=user.email,
    ticket_type_id=price.ticket_type_id,
    ticket_type=price.ticket_type_name,
    unit_price=price.price,
    total_price=price.price,
    ticket_count=1,
    transaction_reference=uuid.uuid4().hex,
    transaction_status=TransactionStatusEnum.SUCCESSFUL,
    reservation_expires_at=datetime.now(UTC) + timedelta(minutes=20),
  )
  session.add(transaction)
  session.flush()
  ticket = Ticket(
    event_id=seed_event.id,
    transaction_id=transaction.id,
    ticket_type_id=price.ticket_type_id,
    ticket_type=price.ticket_type_name,
    user_id=user.id,
    attendee_firstname=user.firstname,
    attendee_lastname=user.lastname,
    attendee_email=user.email,
  )
  session.add(ticket)
  session.commit()
  return ticket


@pytest.mark.parametrize(
  "method,path",
  [
    ("PATCH", "/api/v1/admin/events/{id}/disable"),
    ("POST", "/api/v1/admin/events/delete/{id}"),
    ("DELETE", "/api/v1/admin/events/delete/{id}"),
  ],
)
def test_disabling_preserves_event_prices_purchases_and_audit(
  client, session, seed_event, purchased_ticket, admin, admin_headers, method, path
):
  event_id = seed_event.id
  prior_record = EventRecord(
    event_id=event_id,
    performed_by=admin.id,
    action_type=AdminAction.CREATED,
    description="Original creation record",
  )
  session.add(prior_record)
  session.commit()
  price_ids = set(session.exec(select(TicketPrice.id).where(TicketPrice.event_id == event_id)))
  transaction_id = purchased_ticket.transaction_id
  ticket_id = purchased_ticket.id

  response = client.request(method, path.format(id=event_id), headers=admin_headers)
  assert response.status_code == 200
  assert response.json() == {
    "message": "Event disabled successfully",
    "id": str(event_id),
    "is_active": False,
  }
  session.expire_all()
  assert session.get(Event, event_id).is_active is False
  assert session.get(Ticket, ticket_id).transaction_id == transaction_id
  assert (
    session.get(Transaction, transaction_id).transaction_status == TransactionStatusEnum.SUCCESSFUL
  )
  assert (
    set(session.exec(select(TicketPrice.id).where(TicketPrice.event_id == event_id))) == price_ids
  )
  assert session.get(EventRecord, prior_record.id) is not None
  records = session.exec(select(EventRecord).where(EventRecord.event_id == event_id)).all()
  disabled = [record for record in records if record.action_type == AdminAction.DISABLED]
  assert len(disabled) == 1
  assert disabled[0].performed_by == admin.id
  assert disabled[0].performed_at.tzinfo is not None


def test_disabling_removes_public_sales_but_keeps_admin_details(
  client, session, seed_event, admin_headers
):
  event_id = seed_event.id
  assert (
    client.patch(f"/api/v1/admin/events/{event_id}/disable", headers=admin_headers).status_code
    == 200
  )
  assert client.get(f"/api/v1/events/{event_id}").status_code == 404
  assert client.get("/api/v1/events/").json() == []
  details = client.get(f"/api/v1/admin/events/{event_id}", headers=admin_headers)
  assert details.status_code == 200
  assert details.json()["is_active"] is False
  assert details.json()["prices"][0]["price"] == 5000
  payload = BuyEventTicketIn(
    event_id=event_id,
    firstname="Test",
    lastname="Attendee",
    email="attendee@example.com",
    count=1,
    type="general",
  )
  with pytest.raises(HTTPException) as error:
    reserve_tickets(session, payload, None)
  assert error.value.status_code == 404


def test_disable_requires_admin_and_handles_missing_event(
  client, seed_event, user_headers, admin_headers
):
  path = f"/api/v1/admin/events/{seed_event.id}/disable"
  assert client.patch(path).status_code == 401
  assert client.patch(path, headers=user_headers).status_code == 403
  assert (
    client.patch(f"/api/v1/admin/events/{uuid.uuid4()}/disable", headers=admin_headers).status_code
    == 404
  )


def test_repeat_and_concurrent_disables_record_only_one_transition(
  client, session, seed_event, admin_headers
):
  path = f"/api/v1/admin/events/{seed_event.id}/disable"
  with ThreadPoolExecutor(max_workers=2) as pool:
    responses = list(pool.map(lambda _: client.patch(path, headers=admin_headers), range(2)))
  assert [response.status_code for response in responses] == [200, 200]
  assert client.patch(path, headers=admin_headers).status_code == 200
  session.expire_all()
  assert session.get(Event, seed_event.id).is_active is False
  records = session.exec(
    select(EventRecord).where(
      EventRecord.event_id == seed_event.id, EventRecord.action_type == AdminAction.DISABLED
    )
  ).all()
  assert len(records) == 1


@pytest.fixture
def fail_audit_insert():
  def fail(mapper, connection, target):
    raise IntegrityError("Audit insert rejected", {}, RuntimeError("test failure"))

  sqlalchemy_event.listen(EventRecord, "before_insert", fail)
  yield
  sqlalchemy_event.remove(EventRecord, "before_insert", fail)


@pytest.mark.parametrize("operation", ["create", "edit", "add-price", "disable"])
def test_event_and_audit_failures_roll_back_together(
  client, session, seed_event, admin_headers, fail_audit_insert, operation
):
  event_id = seed_event.id
  original_title = seed_event.title
  extra_type = TicketType(name="vip", title="VIP Admission")
  session.add(extra_type)
  session.commit()
  extra_type_id = extra_type.id
  payload = event_payload(session, seed_event)
  if operation == "create":
    payload["title"] = "Must not be partially created"
    response = client.post("/api/v1/admin/events/create", json=payload, headers=admin_headers)
  elif operation == "edit":
    payload["title"] = "Must not be partially edited"
    payload["prices"][0]["price"] = 9000
    response = client.put(
      f"/api/v1/admin/events/edit/{event_id}", json=payload, headers=admin_headers
    )
  elif operation == "add-price":
    response = client.post(
      f"/api/v1/admin/events/add-price/{event_id}",
      json=[{"ticket_type_id": str(extra_type_id), "price": 10000}],
      headers=admin_headers,
    )
  else:
    response = client.patch(f"/api/v1/admin/events/{event_id}/disable", headers=admin_headers)
  assert response.status_code == 409
  session.expire_all()
  event = session.get(Event, event_id)
  assert event.title == original_title
  assert event.is_active is True
  if operation in ("create", "edit"):
    assert session.exec(select(Event).where(Event.title == payload["title"])).first() is None
  prices = session.exec(select(TicketPrice).where(TicketPrice.event_id == event_id)).all()
  assert len(prices) == 1
  assert prices[0].price == 5000
  assert session.exec(select(EventRecord).where(EventRecord.event_id == event_id)).all() == []


@pytest.mark.parametrize(
  "resource,model", [("event-types", EventType), ("ticket-types", TicketType)]
)
def test_static_event_type_routes_are_accessible_and_paginated(
  client, session, seed_event, admin_headers, resource, model
):
  path = f"/api/v1/admin/events/{resource}"
  response = client.get(path, headers=admin_headers)
  assert response.status_code == 200
  assert response.json()[0]["name"] == session.exec(select(model)).one().name
  assert client.get(f"{path}?offset=1&limit=1", headers=admin_headers).json() == []
  for query in ("offset=-1", "limit=0", "limit=101"):
    assert client.get(f"{path}?{query}", headers=admin_headers).status_code == 422
