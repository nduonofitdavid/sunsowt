from typing import List

from fastapi import APIRouter, HTTPException, status
from sqlmodel import select

from datetime import datetime

from api.lib.helpers import to_uuid4
from model import Event, EventResponse, EventType

from api.deps import SessionDep

router = APIRouter(
    prefix='/events',
    tags=['events']
)

@router.get('/', response_model=List[EventResponse])
async def get_all_events(session: SessionDep, name: str | None = None, event_type: str | None = None):
    today = datetime.today()
    query = (
        select(Event)
        .where(Event.end_date > today)
        .where(Event.is_active == True)
    )

    if name:
        query = query.where(Event.title == name)
    if event_type:
        event_t = session.exec(
            select(EventType)
            .where(EventType.name == event_type)
        ).first()

        if event_t:
            query = query.where(Event.event_type == event_t.id)

    events = session.exec(query).all()
    
    return events   

@router.get('/{id}', response_model=EventResponse)
async def get_single_event(session: SessionDep, id: str):
    today = datetime.today()
    event = session.exec(
        select(Event)
        .where(Event.id == to_uuid4(id))
        .where(Event.is_active == True)
        .where(Event.end_date > today)
    ).one()
    return event



