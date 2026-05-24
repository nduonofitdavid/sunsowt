import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime

from fastapi.responses import JSONResponse
from sqlmodel import select

from api.deps import SessionDep, get_admin_user
from model import EventInPayload, Event, EventType, EventTypeIn, Ticket, TicketPrice, TicketType, TicketTypeIn, Transaction, TransactionStatusEnum, User



router = APIRouter(
    prefix='/admin',
    tags=['admin']
)


# events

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
async def get_single_event(session: SessionDep, id: uuid.UUID):
    event = session.exec(
        select(Event)
        .where(Event.id == id)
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

    existing_event = session.exec(
        select(Event).where(
            Event.title == event.title,
            Event.location == event.location,
            Event.start_date == event.start_date
        )
    ).first()

    if existing_event:
        raise HTTPException(
            detail="event already exists",
            status_code=status.HTTP_409_CONFLICT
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
        ticket_s = session.exec(select(TicketType).where(TicketType.id == t_price.ticket_type_id)).first()
        if not ticket_s:
            raise HTTPException(
                detail=f'Invalid ticket id {t_price.ticket_type_id}',
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        ticket_p = TicketPrice(
            event_id=new_event.id,
            ticket_type_id=ticket_s.id,
            price=t_price.price,
            ticket_type_name=ticket_s.name,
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
        ticket_s = session.exec(
            select(TicketType)
            .where(TicketType.id == t_price.ticket_type_id)
        ).first()

        if not ticket_s:
            raise HTTPException(
                detail=f'Invalid ticket id {t_price.ticket_type_id}',
                status_code=status.HTTP_404_NOT_FOUND
            )

        incoming_ticket_ids.add(ticket_s.id)

        ticketp_s = existing_prices.get(ticket_s.id)

        if ticketp_s:
            ticketp_s.price = t_price.price
        else:
            ticket_p = TicketPrice(
                event_id=event_s.id,
                ticket_type_id=ticket_s.id,
                price=t_price.price,
                ticket_type_name=ticket_s.name,
                date_created=datetime.now(),
            )
            session.add(ticket_p)

    for ticket_type_id, ticket_price in existing_prices.items():
        if ticket_type_id not in incoming_ticket_ids:

            already_purchased = session.exec(
                select(Ticket)
                .where(
                    Ticket.event_id == event_s.id,
                    Ticket.ticket_type_id == ticket_type_id
                )
            ).first()

            if not already_purchased:
                session.delete(ticket_price)

    session.commit()

    return JSONResponse(
        content={"message": "Event edited successfully"},
        status_code=status.HTTP_200_OK
    )


@router.delete('/events/delete/{id}', dependencies=[Depends(get_admin_user)])
async def delete_event(session: SessionDep, id: uuid.UUID):

    event_s = session.exec(
        select(Event)
        .where(Event.id == id)
    ).first()

    if not event_s:
        raise HTTPException(
            detail="the event you tried to delete was not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    tickets = session.exec(
        select(Ticket)
        .where(Ticket.event_id == event_s.id)
    ).all()

    if tickets:
        raise HTTPException(
            detail="You cannot delete an event where tickets have already been purchased, you can only make it inactive",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    session.delete(event_s)
    session.commit()

    return JSONResponse(
        content=None,
        status_code=status.HTTP_204_NO_CONTENT
    )

@router.post('/events/create/event-type', dependencies=[Depends(get_admin_user)])
async def create_event_type(session: SessionDep, event_type_payload: EventTypeIn):
    event_s = session.exec(
        select(EventType)
        .where(EventType.name == event_type_payload.name)
    ).first()
    if event_s:
        raise HTTPException(
            detail=f"Event type of {event_type_payload.name} already exists",
            status_code=status.HTTP_409_CONFLICT
        )

    event_t = EventType(
        name=event_type_payload.name
    )

    session.add(event_t)
    session.commit()

    return JSONResponse(
        content={"message": f"event type {event_type_payload.name} created successfully"},
        status_code=status.HTTP_201_CREATED
    )


@router.post('/events/create/ticket-type', dependencies=[Depends(get_admin_user)])
async def create_ticket_type(session: SessionDep, ticket_type_payload: TicketTypeIn):
    ticket_s = session.exec(
        select(TicketType)
        .where(TicketType.name == ticket_type_payload.name)
    ).first()
    if ticket_s:
        raise HTTPException(
            detail=f"Ticket type of {ticket_type_payload.name} already exists",
            status_code=status.HTTP_409_CONFLICT
        )

    ticket_t = TicketType(
        name=ticket_type_payload.name,
        title=ticket_type_payload.title
    )

    session.add(ticket_t)
    session.commit()

    return JSONResponse(
        content={"message": f"ticket type {ticket_type_payload.name} created successfully"},
        status_code=status.HTTP_201_CREATED
    )


# users

@router.get('/users', dependencies=[Depends(get_admin_user)])
async def get_users(
    session: SessionDep,
    id: uuid.UUID | None = None,
    username: str | None = None,
    email: str | None = None,
    date_created: datetime | None = None
):
    
    query = select(User)

    if id:
        query = query.where(User.id == id)
    if username:
        query = query.where(User.username == username)
    if email:
        query = query.where(User.email == email)
    if date_created:
        query = query.where(User.date_created == date_created)

    users = session.exec(query)
    return users

@router.post('/users/disable-user/{id}', dependencies=[Depends(get_admin_user)])
async def disable_user(
    session: SessionDep,
    id: uuid.UUID
):
    user = session.exec(select(User).where(User.id == id)).first()
    if not user:
        raise HTTPException(
            detail="the user you tried to disable does not exist",
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    user.is_disabled = True
    session.commit()

    return JSONResponse(
        content={"message": "user disabled successfully"},
        status_code=status.HTTP_200_OK
    )

# tickets

@router.get('/tickets', dependencies=[Depends(get_admin_user)])
async def get_tickets(
    session: SessionDep, 
    id: uuid.UUID | None = None, 
    event_title: str | None = None,
    username: str | None = None,
    date_created: datetime | None = None,
):
        
    query = select(Ticket)

    if id:
        query = query.where(Ticket.id == id)
    if event_title:
        event_id = session.exec(
            select(Event.id)
            .where(Event.title == event_title)
        ).first()
        if event_id:
            query = query.where(
                Ticket.event_id == event_id
            )
    if username:
        user_id = session.exec(
            select(User.id)
            .where(User.username == username)
        ).first()

        if user_id:
            query = query.where(
                Ticket.user_id == user_id
            )
    if date_created:
        query = query.where(
            Ticket.date_created == date_created
        )

    tickets = session.exec(query)

    return tickets  


# transactions

@router.get('/transactions', dependencies=[Depends(get_admin_user)])
async def get_transactions(
    session: SessionDep,
    created_at: datetime | None = None,
    completed_at: datetime | None = None,
    is_pending: bool | None = None,
    transaction_reference: str | None = None,
    transaction_status: int | None = None,
    email: str | None = None,
    username: str | None = None,
):

    statement = (
        select(
            Transaction,
            User.username,
            User.email,
            Event.title,
        )
        .join(User, User.id == Transaction.user_id)
        .join(Event, Event.id == Transaction.event_id)
    )

    if transaction_status:
        try:
            transaction_status_enum = TransactionStatusEnum(transaction_status)

            statement = statement.where(
                Transaction.transaction_status == transaction_status_enum
            )
        except ValueError as e:
            print(e)

    if created_at:
        statement = statement.where(
            Transaction.created_at >= created_at
        )

    if completed_at:
        statement = statement.where(
            Transaction.completed_at >= completed_at
        )

    if is_pending is not None:
        statement = statement.where(
            Transaction.is_pending == is_pending
        )

    if transaction_reference:
        statement = statement.where(
            Transaction.transaction_reference.ilike(
                f"%{transaction_reference}%"
            )
        )

    if email:
        statement = statement.where(
            User.email.ilike(
                f"%{email}%"
            )
        )

    if username:
        statement = statement.where(
            User.username.ilike(
                f"%{username}%"
            )
        )

    transactions = session.exec(statement).all()

    results = []

    for transaction, username, email, event_title in transactions:

        results.append({
            "id": str(transaction.id),
            "user_id": str(transaction.user_id),
            "event_id": str(transaction.event_id),
            "ticket_id": str(transaction.ticket_id),
            "event_title": event_title,
            "username": username,
            "email": email,
            "transaction_reference": transaction.transaction_reference,
            "transaction_status": transaction.transaction_status,
            "created_at": transaction.created_at.isoformat(),
            "completed_at": (
                transaction.completed_at.isoformat()
                if transaction.completed_at else None
            ),
            "is_pending": transaction.is_pending,
        })

    return JSONResponse(
        content={
            "count": len(results),
            "transactions": results
        },
        status_code=status.HTTP_200_OK
    )



# edit event such that the price creation is seperate from the event creation itself, we create event first,
# then we add the prices for each event.
