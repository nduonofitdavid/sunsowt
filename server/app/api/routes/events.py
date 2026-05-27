from typing import List
import uuid

from fastapi import APIRouter
from sqlmodel import select

from datetime import datetime, timezone

from model import Event, EventResponse, EventType

from api.deps import SessionDep

router = APIRouter(
    prefix='/events',
    tags=['events']
)

@router.get('/', response_model=List[EventResponse])
async def get_all_events(session: SessionDep, title: str | None = None, event_type: str | None = None):
    today = datetime.now(timezone.utc)

    query = (
        select(
            Event, 
            EventType.name,
        )
        .join(
            EventType, 
            EventType.id == Event.event_type
        )
        .where(Event.end_date > today)
        .where(Event.is_active == True)
        .where(Event.prices.any())
        .order_by(Event.start_date.asc())
    )

    if title:
        query = query.where(
            Event.title.ilike(f"%{title}%")
        )

    if event_type:
        query = query.where(
            EventType.name.ilike(f"%{event_type.strip()}%")
        )

    events = session.exec(query).all()

    results = []
    

    for event, event_type_name in events:
        results.append({
            "id": str(event.id),
            "event_type": event_type_name,
            "image_path": event.image_path,
            "title": event.title,
            "description": event.description,
            "location": event.location,
            "start_date": event.start_date,
            "end_date": event.end_date,
            "created_at": event.created_at,
            "is_featured_event": event.is_featured_event,
            "is_active": event.is_active,
            "prices": event.prices
        })
    
    return results   

@router.get('/{id}', response_model=EventResponse)
async def get_single_event(session: SessionDep, id: uuid.UUID):
    today = datetime.today()
    event = session.exec(
        select(Event)
        .where(Event.id == id)
        .where(Event.is_active == True)
        .where(Event.end_date > today)
    ).one()
    return event



