"""Regression coverage for catalogue privacy and administrative invariants."""

import io
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from PIL import Image
from sqlmodel import select

from app import cloudinary_tools
from app.model import (
  Event,
  EventType,
  NotificationOutbox,
  Ticket,
  TicketHistory,
  TicketPrice,
  TicketStateEnum,
  Transaction,
  TransactionStatusEnum,
)


def _event_payload(session, event):
  event_type = session.get(EventType, event.event_type)
  prices = session.exec(select(TicketPrice).where(TicketPrice.event_id == event.id)).all()
  return {
    "event_type": event_type.name,
    "image_path": event.image_path,
    "title": event.title,
    "description": event.description,
    "location": event.location,
    "start_date": event.start_date.replace(tzinfo=UTC).isoformat(),
    "end_date": event.end_date.replace(tzinfo=UTC).isoformat(),
    "ticket_count": event.ticket_count,
    "is_active": event.is_active,
    "is_featured_event": event.is_featured_event,
    "prices": [
      {"ticket_type_id": str(price.ticket_type_id), "price": price.price} for price in prices
    ],
  }


def _transaction(session, event, *, user=None, state=TransactionStatusEnum.SUCCESSFUL, count=1):
  price = session.exec(select(TicketPrice).where(TicketPrice.event_id == event.id)).first()
  transaction = Transaction(
    user_id=user.id if user else None,
    event_id=event.id,
    buyer_firstname="Guest",
    buyer_lastname="Attendee",
    buyer_email="guest@example.com",
    ticket_type_id=price.ticket_type_id,
    ticket_type=price.ticket_type_name,
    unit_price=price.price,
    total_price=price.price * count,
    ticket_count=count,
    transaction_reference=uuid.uuid4().hex,
    transaction_status=state,
    reservation_expires_at=datetime.now(UTC) + timedelta(minutes=20),
    verification_token_hash="private-hash-never-return",
  )
  session.add(transaction)
  session.commit()
  return transaction


@pytest.fixture
def issued_ticket(session, seed_event, user):
  transaction = _transaction(session, seed_event, user=user)
  ticket = Ticket(
    event_id=seed_event.id,
    transaction_id=transaction.id,
    ticket_type_id=transaction.ticket_type_id,
    ticket_type=transaction.ticket_type,
    user_id=user.id,
    attendee_firstname="Guest",
    attendee_lastname="Attendee",
    attendee_email="guest@example.com",
  )
  session.add(ticket)
  session.commit()
  return ticket


def test_public_single_event_returns_type_name(client, session, seed_event):
  response = client.get(f"/api/v1/events/{seed_event.id}")
  assert response.status_code == 200
  event_type = session.get(EventType, seed_event.event_type)
  assert response.json()["event_type"] == event_type.name
  assert response.json()["prices"][0]["price"] == 5000
  assert "ticket_count" not in response.json()


@pytest.mark.parametrize("visibility", ["missing", "inactive", "unpriced"])
def test_unavailable_events_return_404(client, session, seed_event, visibility):
  event_id = seed_event.id
  if visibility == "missing":
    event_id = uuid.uuid4()
  elif visibility == "inactive":
    seed_event.is_active = False
  else:
    for price in session.exec(
      select(TicketPrice).where(TicketPrice.event_id == seed_event.id)
    ).all():
      session.delete(price)
  session.commit()
  assert client.get(f"/api/v1/events/{event_id}").status_code == 404
  if visibility != "missing":
    assert client.get("/api/v1/events/").json() == []


@pytest.mark.parametrize("query", ["offset=-1", "limit=0", "limit=101"])
def test_catalogue_pagination_is_validated(client, query):
  assert client.get(f"/api/v1/events/?{query}").status_code == 422


def test_event_search_treats_wildcards_as_text(client, seed_event):
  assert client.get("/api/v1/events/", params={"title": "%"}).json() == []


def test_all_admin_routes_require_admin(client, user_headers):
  for route in (
    "users",
    "events",
    "tickets",
    "transactions",
    "events/event-types",
    "events/options",
  ):
    assert client.get(f"/api/v1/admin/{route}").status_code == 401
    assert client.get(f"/api/v1/admin/{route}", headers=user_headers).status_code == 403


def test_event_options_are_lightweight_and_reach_beyond_first_100(
  client, session, seed_event, admin_headers
):
  events = [
    Event(
      **seed_event.model_dump(exclude={"id", "title", "start_date", "is_active"}),
      title=f"Archived night {index:03}",
      start_date=seed_event.start_date - timedelta(minutes=index),
      is_active=False,
    )
    for index in range(101)
  ]
  session.add_all(events)
  session.commit()
  response = client.get(
    "/api/v1/admin/events/options", params={"search": "Archived night"}, headers=admin_headers
  )
  assert response.status_code == 200
  page = response.json()
  assert page["has_more"] is True
  assert len(page["events"]) == 20
  assert set(page["events"][0]) == {"id", "title"}
  last = client.get(
    "/api/v1/admin/events/options",
    params={"search": "Archived night", "offset": 100},
    headers=admin_headers,
  ).json()
  assert last["events"] == [{"id": str(events[-1].id), "title": events[-1].title}]
  assert last["has_more"] is False
  assert (
    client.get(
      "/api/v1/admin/events/options", params={"search": "%"}, headers=admin_headers
    ).json()["events"]
    == []
  )


@pytest.mark.parametrize("query", ["offset=-1", "limit=0", "limit=51", "search=" + "x" * 257])
def test_event_option_queries_are_bounded(client, admin_headers, query):
  assert (
    client.get(f"/api/v1/admin/events/options?{query}", headers=admin_headers).status_code == 422
  )


def test_admin_user_false_filters_and_privacy(client, admin_headers, user):
  response = client.get(
    "/api/v1/admin/users?is_admin=false&is_disabled=false", headers=admin_headers
  )
  assert response.status_code == 200
  assert [row["id"] for row in response.json()] == [str(user.id)]
  for row in response.json():
    assert not {"hashed_password", "password_setup_token", "auth_version"}.intersection(row)


def test_unknown_ticket_filters_return_no_results(client, admin_headers, issued_ticket):
  for query in ({"username": "does-not-exist"}, {"event_title": "does-not-exist"}):
    response = client.get("/api/v1/admin/tickets", params=query, headers=admin_headers)
    assert response.status_code == 200
    assert response.json() == []


def test_admin_transactions_include_guests_without_payment_secrets(
  client, session, seed_event, admin_headers
):
  transaction = _transaction(session, seed_event)
  response = client.get(
    "/api/v1/admin/transactions", params={"email": "guest@example.com"}, headers=admin_headers
  )
  assert response.status_code == 200
  assert response.json()["count"] == 1
  row = response.json()["transactions"][0]
  assert row["id"] == str(transaction.id)
  assert row["user_id"] is None
  assert row["username"] is None
  assert "verification_token_hash" not in row
  assert "private-hash-never-return" not in response.text
  assert (
    client.get(
      "/api/v1/admin/transactions?transaction_status=999", headers=admin_headers
    ).status_code
    == 422
  )


def test_invalid_create_price_does_not_leave_partial_event(
  client, session, seed_event, admin_headers
):
  payload = _event_payload(session, seed_event)
  payload["title"] = "Must not be partially created"
  payload["prices"].append({"ticket_type_id": str(uuid.uuid4()), "price": 10000})
  response = client.post("/api/v1/admin/events/create", json=payload, headers=admin_headers)
  assert response.status_code == 404
  assert session.exec(select(Event).where(Event.title == payload["title"])).first() is None


def test_event_creation_conflict_is_safe(client, session, seed_event, admin_headers):
  response = client.post(
    "/api/v1/admin/events/create", json=_event_payload(session, seed_event), headers=admin_headers
  )
  assert response.status_code == 409
  assert "INSERT" not in response.text
  assert "UNIQUE constraint" not in response.text


def test_event_and_prices_create_together(client, session, seed_event, admin_headers):
  payload = _event_payload(session, seed_event)
  payload["title"] = "New hosted night"
  response = client.post("/api/v1/admin/events/create", json=payload, headers=admin_headers)
  assert response.status_code == 201
  event_id = response.json()["id"]
  event_response = client.get(f"/api/v1/admin/events/{event_id}", headers=admin_headers)
  assert event_response.status_code == 200
  assert event_response.json()["prices"][0]["price"] == 5000
  assert event_response.json()["event_type"] == payload["event_type"]


def test_invalid_edit_price_preserves_original_event(client, session, seed_event, admin_headers):
  original_title = seed_event.title
  payload = _event_payload(session, seed_event)
  payload["title"] = "Must not persist"
  payload["prices"] = [{"ticket_type_id": str(uuid.uuid4()), "price": 5000}]
  assert (
    client.put(
      f"/api/v1/admin/events/edit/{seed_event.id}", json=payload, headers=admin_headers
    ).status_code
    == 404
  )
  session.refresh(seed_event)
  assert seed_event.title == original_title


@pytest.mark.parametrize("state", [TransactionStatusEnum.SUCCESSFUL, TransactionStatusEnum.ONGOING])
def test_event_capacity_cannot_drop_below_sold_or_reserved(
  client, session, seed_event, admin_headers, state
):
  _transaction(session, seed_event, state=state, count=4)
  payload = _event_payload(session, seed_event)
  payload["ticket_count"] = 3
  response = client.put(
    f"/api/v1/admin/events/edit/{seed_event.id}", json=payload, headers=admin_headers
  )
  assert response.status_code == 409
  session.refresh(seed_event)
  assert seed_event.ticket_count == 100


def test_reserved_ticket_prices_cannot_be_changed(client, session, seed_event, admin_headers):
  _transaction(session, seed_event, state=TransactionStatusEnum.ONGOING)
  payload = _event_payload(session, seed_event)
  payload["prices"][0]["price"] = 9000
  assert (
    client.put(
      f"/api/v1/admin/events/edit/{seed_event.id}", json=payload, headers=admin_headers
    ).status_code
    == 409
  )
  assert client.get(f"/api/v1/events/{seed_event.id}").json()["prices"][0]["price"] == 5000


def test_legacy_delete_disables_unbooked_event_and_retains_prices(
  client, session, seed_event, admin_headers
):
  event_id = seed_event.id
  response = client.delete(f"/api/v1/admin/events/delete/{event_id}", headers=admin_headers)
  assert response.status_code == 200
  assert response.json()["is_active"] is False
  session.expire_all()
  assert session.get(Event, event_id).is_active is False
  assert len(session.exec(select(TicketPrice).where(TicketPrice.event_id == event_id)).all()) == 1


def test_events_with_failed_transaction_history_can_be_disabled(
  client, session, seed_event, admin_headers
):
  transaction = _transaction(session, seed_event, state=TransactionStatusEnum.FAILED)
  assert (
    client.delete(f"/api/v1/admin/events/delete/{seed_event.id}", headers=admin_headers).status_code
    == 200
  )
  session.refresh(seed_event)
  assert seed_event.is_active is False
  assert session.get(Transaction, transaction.id) is not None


def test_check_in_is_once_only_and_records_time(client, session, admin_headers, issued_ticket):
  path = f"/api/v1/admin/verify-ticket/{issued_ticket.id}"
  response = client.post(path, headers=admin_headers)
  assert response.status_code == 200
  assert response.json()["checked_in_at"]
  assert client.post(path, headers=admin_headers).status_code == 409
  session.refresh(issued_ticket)
  assert issued_ticket.alread_used is True
  assert issued_ticket.checked_in_at is not None
  history = session.exec(
    select(TicketHistory).where(TicketHistory.ticket_id == issued_ticket.id)
  ).all()
  assert len(history) == 1
  assert history[0].ticket_state == TicketStateEnum.USED


def test_concurrent_check_in_accepts_exactly_one_scan(
  client, session, admin_headers, issued_ticket
):
  path = f"/api/v1/admin/verify-ticket/{issued_ticket.id}"
  with ThreadPoolExecutor(max_workers=2) as pool:
    responses = list(pool.map(lambda _: client.post(path, headers=admin_headers), range(2)))
  assert sorted(response.status_code for response in responses) == [200, 409]
  session.expire_all()
  histories = session.exec(
    select(TicketHistory).where(TicketHistory.ticket_id == issued_ticket.id)
  ).all()
  assert len(histories) == 1
  assert histories[0].ticket_state == TicketStateEnum.USED


@pytest.mark.parametrize("invalid_state", ["revoked", "expired", "unpaid"])
def test_invalid_tickets_cannot_check_in(
  client, session, seed_event, admin_headers, issued_ticket, invalid_state
):
  if invalid_state == "revoked":
    issued_ticket.revoked = True
  elif invalid_state == "expired":
    seed_event.end_date = datetime.now(UTC) - timedelta(hours=1)
  else:
    transaction = session.get(Transaction, issued_ticket.transaction_id)
    transaction.transaction_status = TransactionStatusEnum.REFUNDED
  session.commit()
  assert client.post(
    f"/api/v1/admin/verify-ticket/{issued_ticket.id}", headers=admin_headers
  ).status_code in {403, 409}
  session.refresh(issued_ticket)
  assert issued_ticket.alread_used is False
  assert (
    session.exec(select(TicketHistory).where(TicketHistory.ticket_id == issued_ticket.id)).all()
    == []
  )


def test_revoke_and_reissue_are_guarded_and_notified_atomically(
  client, session, admin_headers, issued_ticket
):
  payload = {"ticket_id": str(issued_ticket.id), "reason": "Customer request"}
  assert (
    client.post(
      "/api/v1/admin/tickets/reissue-ticket", json=payload, headers=admin_headers
    ).status_code
    == 409
  )
  assert (
    client.post("/api/v1/admin/revoke-ticket", json=payload, headers=admin_headers).status_code
    == 200
  )
  assert (
    client.post("/api/v1/admin/revoke-ticket", json=payload, headers=admin_headers).status_code
    == 409
  )
  session.refresh(issued_ticket)
  assert issued_ticket.revoked is True
  assert (
    client.post(
      "/api/v1/admin/tickets/reissue-ticket", json=payload, headers=admin_headers
    ).status_code
    == 200
  )
  assert (
    client.post(
      "/api/v1/admin/tickets/reissue-ticket", json=payload, headers=admin_headers
    ).status_code
    == 409
  )
  session.refresh(issued_ticket)
  assert issued_ticket.revoked is False
  histories = session.exec(
    select(TicketHistory).where(TicketHistory.ticket_id == issued_ticket.id)
  ).all()
  assert sorted(row.ticket_state for row in histories) == [
    TicketStateEnum.REVOKED,
    TicketStateEnum.REISSUED,
  ]
  messages = session.exec(
    select(NotificationOutbox).where(NotificationOutbox.to_email == "guest@example.com")
  ).all()
  assert len(messages) == 2
  assert all(message.sent_at is None for message in messages)


def test_used_ticket_cannot_be_revoked(client, admin_headers, issued_ticket):
  assert (
    client.post(
      f"/api/v1/admin/verify-ticket/{issued_ticket.id}", headers=admin_headers
    ).status_code
    == 200
  )
  response = client.post(
    "/api/v1/admin/revoke-ticket", json={"ticket_id": str(issued_ticket.id)}, headers=admin_headers
  )
  assert response.status_code == 409


def test_profile_upload_rejects_invalid_bytes_without_network(monkeypatch):
  def never_upload(*args, **kwargs):
    pytest.fail("Invalid images must not be uploaded")

  monkeypatch.setattr(cloudinary_tools.cloudinary.uploader, "upload", never_upload)
  for data, expected in [
    (b"not-an-image", 415),
    (b"x" * (cloudinary_tools.MAX_IMAGE_BYTES + 1), 413),
  ]:
    with pytest.raises(HTTPException) as error:
      cloudinary_tools._upload_profile_image(data, "First", "Last")
    assert error.value.status_code == expected


def test_profile_upload_validates_and_resizes_before_upload(monkeypatch):
  for setting in ("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"):
    monkeypatch.setattr(cloudinary_tools.settings, setting, "test-value")
  source = io.BytesIO()
  Image.new("RGB", (2200, 1000), "red").save(source, format="PNG")

  def fake_upload(data, **kwargs):
    with Image.open(data) as image:
      assert image.format == "JPEG"
      assert image.width == 1600
      assert image.height < 1000
    assert kwargs["resource_type"] == "image"
    return {"secure_url": "https://images.example.com/profile.jpg"}

  monkeypatch.setattr(cloudinary_tools.cloudinary.uploader, "upload", fake_upload)
  assert (
    cloudinary_tools._upload_profile_image(source.getvalue(), "First", "Last")
    == "https://images.example.com/profile.jpg"
  )


def test_profile_image_limits_and_missing_configuration(monkeypatch):
  monkeypatch.setattr(cloudinary_tools.settings, "CLOUDINARY_CLOUD_NAME", None)
  source = io.BytesIO()
  Image.new("RGB", (10, 10), "red").save(source, format="PNG")
  with pytest.raises(HTTPException) as unavailable:
    cloudinary_tools._upload_profile_image(source.getvalue(), "First", "Last")
  assert unavailable.value.status_code == 503
  monkeypatch.setattr(cloudinary_tools, "MAX_IMAGE_PIXELS", 50)
  with pytest.raises(HTTPException) as too_large:
    cloudinary_tools._upload_profile_image(source.getvalue(), "First", "Last")
  assert too_large.value.status_code == 413
