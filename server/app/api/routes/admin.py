import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime

from fastapi.responses import JSONResponse
from sqlmodel import select

from api.deps import SessionDep, get_admin_user
from api.lib.helpers import to_uuid4
from model import EventInPayload, Event, EventType, TicketPrice, TicketType



router = APIRouter(
    prefix='/admin',
    tags=['admin']
)

@router.get('/events', dependencies=[Depends(get_admin_user)])
async def get_events_admin(session: SessionDep, name: str | None = None, event_type: str | None = None):
    query = (
        select(Event)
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

    if not events:
        raise HTTPException(
            detail="No event found",
            status_code=status.HTTP_404_NOT_FOUND,            
        )
    
    return events 


@router.get('/events/ticket-types', dependencies=[Depends(get_admin_user)])
async def get_ticket_types(session: SessionDep):
    ticket_types = session.exec(select(TicketType)).all()
    return ticket_types

@router.get('/events/{id}', dependencies=[Depends(get_admin_user)])
async def get_single_event(session: SessionDep, id: str):
    event = session.exec(
        select(Event)
        .where(Event.id == to_uuid4(id))
    ).one()
    return event


@router.post('/events/create', dependencies=[Depends(get_admin_user)])
async def create_event_admin(session: SessionDep, event: EventInPayload):
    event_type_id = session.exec(select(EventType.id).where(EventType.name == event.event_type)).first()

    if not event_type_id:
        raise HTTPException(
            detail='event type does not exist',
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    new_event = Event(
        title=event.title,
        event_type=event_type_id,
        image_path=event.image_path,
        description=event.description,
        location=event.location,
        start_date=event.start_date,
        end_date=event.end_date,
        is_featured_event=event.is_featured_event,
        is_active=event.is_active,
    )

    session.add(new_event)
    session.commit()
    session.refresh(new_event)

    for t_price in event.prices:
        ticket_id = session.exec(select(TicketType.id).where(TicketType.id == t_price.ticket_type_id)).first()
        if not ticket_id:
            raise HTTPException(
                detail=f'Invalid ticket id {t_price.ticket_type_id}',
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        ticket_p = TicketPrice(
            event_id=new_event.id,
            ticket_type_id=ticket_id,
            price=t_price.price,
            date_created=datetime.now(),
        )
        session.add(ticket_p)
        session.commit()
    
    return JSONResponse(
        content={"message": "event created successfully"},
        status_code=status.HTTP_201_CREATED
    )

@router.put('/events/edit/{id}', dependencies=[Depends(get_admin_user)])
async def edit_event(
    session: SessionDep,
    id: uuid.UUID,
    edited_event: EventInPayload
):
    event_s = session.exec(
        select(Event)
        .where(Event.id == id)
    ).first()

    if not event_s:
        raise HTTPException(
            detail="The event you tried to edit does not exist",
            status_code=status.HTTP_404_NOT_FOUND
        )

    event_type_id = session.exec(
        select(EventType.id)
        .where(EventType.name == edited_event.event_type)
    ).first()

    if not event_type_id:
        raise HTTPException(
            detail=f'event type {edited_event.event_type} does not exist',
            status_code=status.HTTP_404_NOT_FOUND
        )

    event_s.title = edited_event.title
    event_s.event_type = event_type_id
    event_s.image_path = edited_event.image_path
    event_s.description = edited_event.description
    event_s.location = edited_event.location
    event_s.start_date = edited_event.start_date
    event_s.end_date = edited_event.end_date
    event_s.is_featured_event = edited_event.is_featured_event
    event_s.is_active = edited_event.is_active

    existing_prices = {
        ticket.ticket_type_id: ticket
        for ticket in session.exec(
            select(TicketPrice)
            .where(TicketPrice.event_id == event_s.id)
        ).all()
    }

    incoming_ticket_ids = set()

    for t_price in edited_event.prices:
        ticket_id = session.exec(
            select(TicketType.id)
            .where(TicketType.id == t_price.ticket_type_id)
        ).first()

        if not ticket_id:
            raise HTTPException(
                detail=f'Invalid ticket id {t_price.ticket_type_id}',
                status_code=status.HTTP_404_NOT_FOUND
            )

        incoming_ticket_ids.add(ticket_id)

        ticketp_s = existing_prices.get(ticket_id)

        if ticketp_s:
            ticketp_s.price = t_price.price
        else:
            ticket_p = TicketPrice(
                event_id=event_s.id,
                ticket_type_id=ticket_id,
                price=t_price.price,
                date_created=datetime.now(),
            )
            session.add(ticket_p)

    for ticket_type_id, ticket_price in existing_prices.items():
        if ticket_type_id not in incoming_ticket_ids:
            session.delete(ticket_price)

    session.commit()

    return JSONResponse(
        content={"message": "Event edited successfully"},
        status_code=status.HTTP_200_OK
    )


@router.post('/events/create/event-type', dependencies=[Depends(get_admin_user)])
async def create_event_type(session: SessionDep, event_type: str):
    event_s = session.exec(
        select(EventType)
        .where(EventType.name == event_type)
    ).first()
    if event_s:
        raise HTTPException(
            detail=f"Event type of {event_type} already exists",
            status_code=status.HTTP_409_CONFLICT
        )

    event_t = EventType(
        name=event_type
    )

    session.add(event_t)
    session.commit()

    return JSONResponse(
        content={"message": f"event type {event_type} created successfully"},
        status_code=status.HTTP_201_CREATED
    )


@router.post('/events/create/ticket-type', dependencies=[Depends(get_admin_user)])
async def create_ticket_type(session: SessionDep, ticket_type: str):
    ticket_s = session.exec(
        select(TicketType)
        .where(TicketType.name == ticket_type)
    ).first()
    if ticket_s:
        raise HTTPException(
            detail=f"Ticket type of {ticket_type} already exists",
            status_code=status.HTTP_409_CONFLICT
        )

    ticket_t = TicketType(
        name=ticket_type
    )

    session.add(ticket_t)
    session.commit()

    return JSONResponse(
        content={"message": f"ticket type {ticket_type} created successfully"},
        status_code=status.HTTP_201_CREATED
    )

