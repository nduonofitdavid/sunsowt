"""Public event catalogue and published photo library."""

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import selectinload
from sqlmodel import select

from app.api.deps import SessionDep
from app.core.datetime import as_utc
from app.model import Event, EventResponse, EventType

router = APIRouter(prefix="/events", tags=["events"])


def event_payload(event: Event, event_type_name: str) -> dict:
  """Keep catalogue and admin serialization consistent without exposing relations."""
  return {
    "id": event.id,
    "event_type": event_type_name,
    "image_path": event.image_path,
    "gallery_images": event.gallery_images,
    "title": event.title,
    "description": event.description,
    "location": event.location,
    "start_date": as_utc(event.start_date),
    "end_date": as_utc(event.end_date),
    "created_at": as_utc(event.created_at),
    "ticket_count": event.ticket_count,
    "is_featured_event": event.is_featured_event,
    "is_active": event.is_active,
    "prices": event.prices,
  }


@router.get("/", response_model=list[EventResponse])
def get_all_events(session: SessionDep, title: str | None = Query(default=None, max_length=256), event_type: str | None = Query(default=None, max_length=20), offset: int = Query(default=0, ge=0), limit: int = Query(default=100, ge=1, le=100)):
  query = (
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .where(
      Event.end_date > datetime.now(UTC),
      Event.is_active.is_(True),
      Event.prices.any(),
    )
    .order_by(Event.start_date.asc(), Event.id.asc())
  )

  if title and title.strip():
    query = query.where(Event.title.icontains(title.strip(), autoescape=True))
  if event_type and event_type.strip():
    query = query.where(EventType.name.icontains(event_type.strip(), autoescape=True))
  rows = session.exec(query.offset(offset).limit(limit)).all()
  return [event_payload(event, name) for event, name in rows]


@router.get("/past", response_model=list[EventResponse])
def get_past_events(session: SessionDep, offset: int = Query(default=0, ge=0), limit: int = Query(default=24, ge=1, le=100)):
  """Published past events remain available as a photo archive."""
  rows = session.exec(
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .where(Event.end_date <= datetime.now(UTC), Event.is_active.is_(True))
    .order_by(Event.end_date.desc(), Event.id.asc())
    .offset(offset)
    .limit(limit)
  ).all()
  return [event_payload(*row) for row in rows]


@router.get("/library/categories", response_model=list[str])
def get_event_library_categories(session: SessionDep):
  """Offer only categories that have published photo albums."""
  return session.exec(
    select(EventType.name)
    .join(Event, Event.event_type == EventType.id)
    .where(Event.is_active.is_(True), Event.gallery_images != [])
    .distinct()
    .order_by(EventType.name.asc())
  ).all()


@router.get("/library", response_model=list[EventResponse])
def get_event_library(session: SessionDep, title: str | None = Query(default=None, max_length=256), event_type: str | None = Query(default=None, max_length=20), offset: int = Query(default=0, ge=0), limit: int = Query(default=24, ge=1, le=100)):
  """Read published albums across past and upcoming events, without ticket requirements."""
  query = (
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .where(Event.is_active.is_(True), Event.gallery_images != [])
    .order_by(Event.start_date.desc(), Event.id.asc())
  )

  if title and title.strip():
    query = query.where(Event.title.icontains(title.strip(), autoescape=True))
  if event_type and event_type.strip():
    query = query.where(EventType.name == event_type.strip())

  rows = session.exec(query.offset(offset).limit(limit)).all()
  return [event_payload(*row) for row in rows]


@router.get("/{id}", response_model=EventResponse)
def get_single_event(session: SessionDep, id: uuid.UUID):
  row = session.exec(
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .where(
      Event.id == id,
      Event.is_active.is_(True),
      or_(Event.end_date <= datetime.now(UTC), Event.prices.any(), Event.gallery_images != []),
    )
  ).first()
  if row is None:
    raise HTTPException(status_code=404, detail="Event not found")
  return event_payload(*row)
