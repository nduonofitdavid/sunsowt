"""Event galleries validate URLs, preserve legacy edits, and retain photo order."""

import uuid
from datetime import UTC, datetime, timedelta
from inspect import unwrap
from unittest.mock import Mock

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlmodel import select

from app.api.routes import admin
from app.api.routes.events import event_payload
from app.model import (
  AdminAction,
  Event,
  EventGalleryIn,
  EventInPayload,
  EventRecord,
  EventResponse,
  EventType,
  TicketPrice,
)


def payload(**changes):
  fields = {
    "event_type": "DJ nights",
    "image_path": "https://images.example.com/cover.jpg",
    "title": "Next night",
    "description": "Music and company",
    "location": "Lagos",
    "start_date": datetime.now(UTC) + timedelta(days=1),
    "end_date": datetime.now(UTC) + timedelta(days=2),
    "ticket_count": 100,
    "is_active": True,
    "prices": [{"ticket_type_id": uuid.uuid4(), "price": 5000}],
  }
  return EventInPayload(**(fields | changes))


@pytest.mark.parametrize(
  "photos",
  [
    ["javascript:alert(1)"],
    ["https://images.example.com/" + "a" * 500],
    [f"https://images.example.com/{index}.jpg" for index in range(13)],
    ["https://IMAGES.example.com", "https://images.example.com/"],
  ],
)
def test_invalid_gallery_is_rejected(photos):
  with pytest.raises(ValidationError):
    payload(gallery_images=photos)
  with pytest.raises(ValidationError):
    EventGalleryIn(gallery_images=photos)


def test_gallery_update_requires_explicit_photos():
  with pytest.raises(ValidationError):
    EventGalleryIn()
  with pytest.raises(ValidationError):
    EventGalleryIn(gallery_images=[], is_active=True)


@pytest.mark.parametrize("photos", [[], ["https://images.example.com/room.jpg"]])
def test_gallery_updates_disabled_events_without_changing_ticket_details(monkeypatch, photos):
  event = Event(
    **payload(is_active=False).model_dump(exclude={"prices", "event_type"}),
    event_type=uuid.uuid4(),
  )
  session = Mock()
  lock = Mock(return_value=event)
  monkeypatch.setattr(admin, "lock_event", lock)
  original = (event.title, event.start_date, event.end_date, event.ticket_count)

  result = unwrap(admin.update_event_gallery)(
    Mock(), Mock(), session, event.id, Mock(id=uuid.uuid4()), EventGalleryIn(gallery_images=photos)
  )

  lock.assert_called_once_with(session, event.id)
  assert event.gallery_images == photos
  assert (event.title, event.start_date, event.end_date, event.ticket_count) == original
  assert event.is_active is False
  record = session.add.call_args.args[0]
  assert isinstance(record, EventRecord)
  assert record.event_id == event.id
  assert record.action_type == AdminAction.EDITED
  session.commit.assert_called_once()
  assert result["gallery_images"] == photos


def test_gallery_update_of_missing_event_does_not_commit(monkeypatch):
  session = Mock()
  monkeypatch.setattr(admin, "lock_event", lambda *_: None)
  with pytest.raises(HTTPException) as error:
    unwrap(admin.update_event_gallery)(
      Mock(), Mock(), session, uuid.uuid4(), Mock(), EventGalleryIn(gallery_images=[])
    )
  assert error.value.status_code == 404
  session.commit.assert_not_called()


def test_gallery_order_and_independent_empty_defaults():
  photos = [f"https://images.example.com/{index}.jpg" for index in range(12)]
  assert payload(gallery_images=photos).gallery_images == photos
  first, second = payload(), payload()
  first.gallery_images.append(photos[0])
  assert second.gallery_images == []


@pytest.mark.parametrize(
  "change", [{}, {"gallery_images": []}, {"gallery_images": ["https://images.example.com/new.jpg"]}]
)
def test_event_edit_preserves_omitted_gallery_and_records_changes(monkeypatch, change):
  original = ["https://images.example.com/previous.jpg"]
  event_type = EventType(name="DJ nights")
  event = Event(**payload().model_dump(exclude={"prices", "event_type"}), event_type=event_type.id)
  event.gallery_images = original.copy()
  session = Mock()
  session.exec.return_value.all.return_value = []
  monkeypatch.setattr(admin, "_get_event_type", lambda *_: event_type)
  monkeypatch.setattr(admin, "_validate_prices", lambda *_: {})
  monkeypatch.setattr(admin, "lock_event", lambda *_: event)
  monkeypatch.setattr(admin, "occupied_capacity", lambda *_: 0)
  monkeypatch.setattr(admin, "_add_prices", Mock())
  administrator = Mock(id=uuid.uuid4())

  admin.edit_event(session, event.id, administrator, payload(**change))

  assert event.gallery_images == change.get("gallery_images", original)
  record = session.add.call_args.args[0]
  assert isinstance(record, EventRecord)
  assert record.action_type == AdminAction.EDITED
  assert record.event_id == event.id
  session.commit.assert_called_once()


def test_gallery_serializes_in_public_event_response():
  photos = ["https://images.example.com/one.jpg", "https://images.example.com/two.jpg"]
  event = Event(
    **payload(gallery_images=photos).model_dump(exclude={"prices", "event_type"}),
    event_type=uuid.uuid4(),
  )
  response = EventResponse.model_validate(event_payload(event, "DJ nights"))
  assert response.gallery_images == photos


def test_gallery_persists_across_create_edit_and_disable(
  client, session, seed_event, admin_headers
):
  from tests.test_events_admin import _event_payload

  photos = ["https://images.example.com/two.jpg", "https://images.example.com/one.jpg"]
  fields = _event_payload(session, seed_event) | {
    "title": "Gallery night",
    "gallery_images": photos,
  }
  created = client.post("/api/v1/admin/events/create", json=fields, headers=admin_headers)
  assert created.status_code == 201
  event_id = created.json()["id"]
  assert client.get(f"/api/v1/events/{event_id}").json()["gallery_images"] == photos
  fields.pop("gallery_images")
  assert (
    client.put(
      f"/api/v1/admin/events/edit/{event_id}", json=fields, headers=admin_headers
    ).status_code
    == 200
  )
  assert (
    client.patch(f"/api/v1/admin/events/{event_id}/disable", headers=admin_headers).status_code
    == 200
  )
  session.expire_all()
  assert session.get(Event, uuid.UUID(event_id)).gallery_images == photos
  details = client.get(f"/api/v1/admin/events/{event_id}", headers=admin_headers)
  assert details.json()["gallery_images"] == photos
  fields["gallery_images"] = []
  assert (
    client.put(
      f"/api/v1/admin/events/edit/{event_id}", json=fields, headers=admin_headers
    ).status_code
    == 200
  )
  session.expire_all()
  assert session.get(Event, uuid.UUID(event_id)).gallery_images == []


def test_public_archive_retains_past_unpriced_events_and_photos(client, session, seed_event):
  seed_event.start_date = datetime.now(UTC) - timedelta(days=2)
  seed_event.end_date = datetime.now(UTC) - timedelta(days=1)
  seed_event.gallery_images = ["https://images.example.com/previous-night.jpg"]
  for price in session.exec(select(TicketPrice).where(TicketPrice.event_id == seed_event.id)):
    session.delete(price)
  session.commit()

  assert client.get("/api/v1/events/").json() == []
  response = client.get(f"/api/v1/events/{seed_event.id}")
  assert response.status_code == 200
  assert response.json()["gallery_images"] == seed_event.gallery_images
  assert response.json()["prices"] == []
  archive = client.get("/api/v1/events/past")
  assert archive.status_code == 200
  assert [event["id"] for event in archive.json()] == [str(seed_event.id)]
  assert client.get("/api/v1/events/past?offset=1").json() == []
  assert client.get("/api/v1/events/past?limit=101").status_code == 422

  seed_event.is_active = False
  session.commit()
  assert client.get("/api/v1/events/past").json() == []
  assert client.get(f"/api/v1/events/{seed_event.id}").status_code == 404


def test_library_reads_published_unpriced_albums_and_categories(client, session, seed_event):
  assert client.get("/api/v1/events/library").json() == []
  assert client.get("/api/v1/events/library/categories").json() == []
  photos = ["https://images.example.com/library.jpg"]
  seed_event.gallery_images = photos
  for price in session.exec(select(TicketPrice).where(TicketPrice.event_id == seed_event.id)):
    session.delete(price)
  session.commit()

  response = client.get("/api/v1/events/library")
  assert response.status_code == 200
  assert [event["id"] for event in response.json()] == [str(seed_event.id)]
  assert response.json()[0]["gallery_images"] == photos
  assert client.get("/api/v1/events/library/categories").json() == ["DJ nights"]
  assert client.get(f"/api/v1/events/{seed_event.id}").status_code == 200
  assert client.get("/api/v1/events/library?title=%25").json() == []
  assert client.get("/api/v1/events/library?event_type=missing").json() == []
  assert client.get("/api/v1/events/library?event_type=DJ").json() == []
  assert len(client.get("/api/v1/events/library?event_type=DJ%20nights").json()) == 1
  assert client.get("/api/v1/events/library?offset=1").json() == []
  assert client.get("/api/v1/events/library?limit=101").status_code == 422

  seed_event.is_active = False
  session.commit()
  assert client.get("/api/v1/events/library").json() == []
  assert client.get("/api/v1/events/library/categories").json() == []


def test_gallery_patch_is_admin_only_and_does_not_require_prices(
  client, session, seed_event, user_headers, admin_headers
):
  for price in session.exec(select(TicketPrice).where(TicketPrice.event_id == seed_event.id)):
    session.delete(price)
  session.commit()
  path = f"/api/v1/admin/events/{seed_event.id}/gallery"
  fields = {"gallery_images": ["https://images.example.com/new-photo.jpg"]}
  assert client.patch(path, json=fields).status_code == 401
  assert client.patch(path, json=fields, headers=user_headers).status_code == 403
  response = client.patch(path, json=fields, headers=admin_headers)
  assert response.status_code == 200
  assert response.json()["gallery_images"] == fields["gallery_images"]
  session.expire_all()
  assert session.get(Event, seed_event.id).gallery_images == fields["gallery_images"]
  assert client.patch(path, json={"gallery_images": []}, headers=admin_headers).status_code == 200
  session.expire_all()
  assert session.get(Event, seed_event.id).gallery_images == []
