from typing import Annotated, List
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from datetime import datetime, timezone

from fastapi.responses import JSONResponse
from sqlmodel import select
from sqlalchemy.exc import IntegrityError

from api.deps import SessionDep, get_admin_user
from model import EventInPayload, Event, EventResponseAdmin, EventType, EventTypeIn, RevokeXReissueTicketIn, Ticket, TicketHistory, TicketPrice, TicketPriceIn, TicketStateEnum, TicketType, TicketTypeIn, Transaction, TransactionStatusEnum, User



router = APIRouter(
    prefix='/admin',
    tags=['admin']
)


DATETIME_FORMATER = "%A, %B %d, %Y at %H:%M:%S"

# events

@router.get('/events', dependencies=[Depends(get_admin_user)], response_model=List[EventResponseAdmin])
async def get_events_admin(
    session: SessionDep, 
    title: str | None = None, 
    event_type: str | None = None,
    offset: int = 0,
    limit: int = Query(default=100, le=100)
):
    query = (
        select(
            Event,
            EventType.name,
        )
        .join(
            EventType, 
            EventType.id == Event.event_type
        )
    )

    if title:
        query = query.where(
            Event.title.ilike(f"%{title}%")
        )
    if event_type:

        query = query.where(
            EventType.name.ilike(f"%{event_type.strip()}%")
        )

    events = session.exec(
        query
        .offset(offset)
        .limit(limit)
    ).all()
    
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


@router.get('/events/ticket-types', dependencies=[Depends(get_admin_user)])
async def get_ticket_types(session: SessionDep):

    ticket_types = session.exec(select(TicketType)).all()
    return ticket_types

@router.get('/events/{id}', dependencies=[Depends(get_admin_user)])
async def get_single_event(session: SessionDep, id: uuid.UUID):

    event = session.exec(
        select(Event)
        .where(Event.id == id)
    ).first()

    if not event:
        raise HTTPException(
            detail="event not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
    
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
        ticket_count=event.ticket_count,
        is_featured_event=event.is_featured_event,
        is_active=event.is_active,
    )

    session.add(new_event)
    session.commit()
    session.refresh(new_event)
    if event.prices:
        for t_price in event.prices:
            ticket_s = session.exec(select(TicketType).where(TicketType.id == t_price.ticket_type_id)).first()
            if not ticket_s:
                raise HTTPException(
                    detail='Invalid ticket id {t_price.ticket_type_id}',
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

@router.post(
    '/events/add-price/{event_id}',
    dependencies=[Depends(get_admin_user)]
)
async def add_event_price(
    session: SessionDep,
    event_id: uuid.UUID,
    prices: List[TicketPriceIn]
):

    try:
        # if the price payload is empty
        if not prices:
            raise HTTPException(
                detail="prices payload cannot be empty",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        event_s = session.exec(
            select(Event)
            .where(Event.id == event_id)
        ).first()

        # if the event does not exist
        if not event_s:
            raise HTTPException(
                detail="Event does not exist",
                status_code=status.HTTP_404_NOT_FOUND
            )

        ticket_type_ids = [
            p.ticket_type_id
            for p in prices
        ]

        if len(ticket_type_ids) != len(set(ticket_type_ids)):
            raise HTTPException(
                detail="Duplicate ticket_type_id detected in payload",
                status_code=status.HTTP_400_BAD_REQUEST
            )

        ticket_type_ids_dict = {
            tt.id: tt
            for tt in session.exec(
                select(TicketType)
                .where(TicketType.id.in_(ticket_type_ids))
            ).all()
        }

        already_created_tickets = set(
            session.exec(
                select(TicketPrice.ticket_type_id)
                .where(TicketPrice.event_id == event_id)
            ).all()
        )

        for t_price in prices:

            ticket_s = ticket_type_ids_dict.get(
                t_price.ticket_type_id
            )

            if not ticket_s:
                raise HTTPException(
                    detail=f"Invalid ticket id {t_price.ticket_type_id}",
                    status_code=status.HTTP_404_NOT_FOUND
                )

            if t_price.price <= 0:
                raise HTTPException(
                    detail=(
                        f"Price must be greater than 0 "
                        f"for ticket type {ticket_s.name}"
                    ),
                    status_code=status.HTTP_400_BAD_REQUEST
                )

            if t_price.ticket_type_id in already_created_tickets:
                raise HTTPException(
                    detail=(
                        f"ticket price "
                        f"{ticket_s.name} already added"
                    ),
                    status_code=status.HTTP_409_CONFLICT
                )

            ticket_p = TicketPrice(
                event_id=event_id,
                ticket_type_id=ticket_s.id,
                ticket_type_name=ticket_s.name,
                price=t_price.price,
                date_created=datetime.now(timezone.utc),
            )

            session.add(ticket_p)

        session.commit()

        return JSONResponse(
            content={
                "message": "prices added successfully"
            },
            status_code=status.HTTP_201_CREATED
        )

    except HTTPException:
        session.rollback()
        raise

    except Exception as e:
        session.rollback()

        raise HTTPException(
            detail=str(e),
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.put('/events/edit/{id}', dependencies=[Depends(get_admin_user)])
async def edit_event(
    session: SessionDep,
    id: uuid.UUID,
    edited_event: EventInPayload
):
    try:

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

        if edited_event.start_date >= edited_event.end_date:
            raise HTTPException(
                detail="start_date must be earlier than end_date",
                status_code=status.HTTP_400_BAD_REQUEST
            )

        if edited_event.prices:

            incoming_ids = [
                p.ticket_type_id
                for p in edited_event.prices
            ]

            if len(incoming_ids) != len(set(incoming_ids)):
                raise HTTPException(
                    detail="Duplicate ticket_type_id detected in prices payload",
                    status_code=status.HTTP_400_BAD_REQUEST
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
        event_s.ticket_count = edited_event.ticket_count

        existing_prices = {
            ticket.ticket_type_id: ticket
            for ticket in session.exec(
                select(TicketPrice)
                .where(TicketPrice.event_id == event_s.id)
            ).all()
        }

        requested_ticket_type_ids = []

        if edited_event.prices:
            requested_ticket_type_ids = [
                p.ticket_type_id
                for p in edited_event.prices
            ]

        ticket_types = {
            ticket.id: ticket
            for ticket in session.exec(
                select(TicketType)
                .where(
                    TicketType.id.in_(requested_ticket_type_ids)
                )
            ).all()
        }

        incoming_ticket_ids = set()

        if edited_event.prices:

            for t_price in edited_event.prices:

                ticket_s = ticket_types.get(t_price.ticket_type_id)

                if not ticket_s:
                    raise HTTPException(
                        detail=f'Invalid ticket id {t_price.ticket_type_id}',
                        status_code=status.HTTP_404_NOT_FOUND
                    )

                if t_price.price <= 0:
                    raise HTTPException(
                        detail=f'Price must be greater than 0 for ticket type {ticket_s.name}',
                        status_code=status.HTTP_400_BAD_REQUEST
                    )

                incoming_ticket_ids.add(ticket_s.id)

                ticketp_s = existing_prices.get(ticket_s.id)

                if ticketp_s:

                    already_purchased = session.exec(
                        select(Ticket.id)
                        .where(
                            Ticket.event_id == event_s.id,
                            Ticket.ticket_type_id == ticket_s.id
                        )
                    ).first()

                    if (
                        already_purchased
                        and ticketp_s.price != t_price.price
                    ):
                        raise HTTPException(
                            detail=(
                                f"Cannot edit price for ticket type "
                                f"'{ticket_s.name}' because tickets "
                                f"have already been purchased"
                            ),
                            status_code=status.HTTP_400_BAD_REQUEST
                        )

                    ticketp_s.price = t_price.price

                else:
                    ticket_p = TicketPrice(
                        event_id=event_s.id,
                        ticket_type_id=ticket_s.id,
                        price=t_price.price,
                        ticket_type_name=ticket_s.name,
                        date_created=datetime.now(timezone.utc),
                    )

                    session.add(ticket_p)

        for ticket_type_id, ticket_price in existing_prices.items():

            if ticket_type_id not in incoming_ticket_ids:

                already_purchased = session.exec(
                    select(Ticket.id)
                    .where(
                        Ticket.event_id == event_s.id,
                        Ticket.ticket_type_id == ticket_type_id
                    )
                ).first()

                if not already_purchased:
                    session.delete(ticket_price)

        session.commit()

        return JSONResponse(
            content={
                "message": "Event edited successfully"
            },
            status_code=status.HTTP_200_OK
        )

    except HTTPException:
        session.rollback()
        raise

    except Exception as e:
        session.rollback()

        raise HTTPException(
            detail=str(e),
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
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
    date_created: datetime | None = None,
    is_admin: bool | None = None,
    is_disabled: bool | None = None,
    offset: int = 0,
    limit: int = Query(default=100, le=100)
):
    
    query = select(User)

    if id:
        query = query.where(User.id == id)
    if username:
        query = query.where(User.username == username)
    if email:
        query = query.where(User.email == email)
    if date_created:
        date_created_utc = date_created.astimezone(timezone.utc)
        query = query.where(User.date_created == date_created_utc)
    if is_admin:
        query = query.where(User.is_admin == True)
    if is_disabled:
        query = query.where(User.is_disabled == True)

    users = session.exec(
        query
        .offset(offset)
        .limit(limit)
    ).all()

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
    offset: int = 0,
    limit: int = Query(default=100, le=100)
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

    tickets = session.exec(
        query
        .offset(offset)
        .limit(limit)
    ).all()

    return tickets  


# transactions

@router.get('/transactions', dependencies=[Depends(get_admin_user)])
async def get_transactions(
    session: SessionDep,
    created_at: datetime | None = None,
    completed_at: datetime | None = None,
    transaction_reference: str | None = None,
    transaction_status: int | None = None,
    email: str | None = None,
    username: str | None = None,
    offset: int = 0,
    limit: int = Query(default=100, le=100)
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

    transactions = session.exec(
        statement
        .offset(offset)
        .limit(limit)
    ).all()

    results = []

    for transaction, username, email, event_title in transactions:

        results.append({
            "id": str(transaction.id),
            "user_id": str(transaction.user_id),
            "event_id": str(transaction.event_id),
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
        })

    return JSONResponse(
        content={
            "count": len(results),
            "transactions": results
        },
        status_code=status.HTTP_200_OK
    )


@router.post('/verify-ticket/{ticket_id}')
async def verify_ticket_admin(
    session: SessionDep, 
    ticket_id: uuid.UUID,
    admin_user: Annotated[User, Depends(get_admin_user)]
):
    all_data = session.exec(
        select(
            Ticket,
            Event,
        )
        .join(Event, Event.id == Ticket.event_id)
        .where(Ticket.id == ticket_id)
    ).first()

    if not all_data:
        raise HTTPException(
            detail="ticket not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    tkt, event = all_data

    if datetime.now(timezone.utc) > event.end_date.astimezone(timezone.utc):
        raise HTTPException(
            detail="The ticket has expired, date has passed",
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    if tkt.alread_used:
        tkt_used_date = session.exec(
            select(
                TicketHistory.performed_at,
            )
            .where(TicketHistory.ticket_id == tkt.id)
            .where(TicketHistory.ticket_state == TicketStateEnum.USED)
            .order_by(TicketHistory.performed_at.desc())
        )

        raise HTTPException(
            detail=f"This ticket has been used already at {tkt_used_date}",
            status_code=status.HTTP_403_FORBIDDEN
        )

    tkt.alread_used = True

    ticket_history = TicketHistory(
        ticket_id=tkt.id,
        ticket_state=TicketStateEnum.USED,
        performed_by=admin_user.id,
        performed_at=datetime.now(timezone.utc),
    )

    try:
        session.add(tkt)
        session.add(ticket_history)
        session.commit()

        return {
            "detail": "ticket verified successfully"
        }

    except Exception as e:
        print(e)
        
        raise HTTPException(
            detail="Sorry, your request could not be processed right now, try again later",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    

@router.post('/revoke-ticket')
async def revoke_ticket_admin(
    request: Request,
    session: SessionDep,
    rev_payload: RevokeXReissueTicketIn,
    admin_user: Annotated[User, Depends(get_admin_user)]
):
    
    ticket_data = session.exec(
        select(
            Ticket,
            TicketHistory,
            Event.title,
            Event.start_date,
        )
        .join(TicketHistory, TicketHistory.ticket_id == Ticket.id).order_by(TicketHistory.performed_at.desc())
        .join(Event, Event.id == Ticket.event_id)
        .where(Ticket.id == rev_payload.ticket_id)
    ).first()

    if not ticket_data:
        raise HTTPException(
            detail="This ticket does not exist",
            status_code=status.HTTP_404_NOT_FOUND
        )

    tkt, tkt_history, event_title, event_strt_dt = ticket_data

    if tkt.revoked:

        raise HTTPException(
            detail=f"This ticket has already been revoked by an Admin at {datetime.strftime(tkt_history.performed_at, DATETIME_FORMATER)}",
            status_code=status.HTTP_409_CONFLICT
        )
    
    # can you revoke a used ticket? that is something to look into.

    tkt.revoked=True

    tkt_history_n = TicketHistory(
        ticket_id=tkt.id,
        ticket_state=TicketStateEnum.REVOKED,
        performed_by=admin_user.id,
        performed_at=datetime.now(timezone.utc),
        reason=rev_payload.reason
    )

    session.add(tkt)
    session.add(tkt_history_n)

    try:
        session.commit()

        await request.app.state.redis.enqueue_job(
            "send_email_task",
            to_email=tkt.attendee_email,
            subject="Ticket Revoked",
            template_name="revoked_ticket.html",
            context={
                "firstname": tkt.attendee_firstname,
                "event_name": event_title,
                "event_date": datetime.strftime(event_strt_dt, DATETIME_FORMATER)
            },
            _queue_name="high_priority"
        )

        return {
            "detail": "ticket revoked successfully"
        }
    
    except Exception as e:
        session.rollback()
        print(e)
        raise HTTPException(
            detail="Sorry, an error occured",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    

@router.post('/tickets/reissue-ticket')
async def reissue_ticket(
    request: Request,
    session: SessionDep,
    reissue_in: RevokeXReissueTicketIn,
    admin_user: Annotated[User, Depends(get_admin_user)]
):
    all_data = session.exec(
        select(
            Ticket,
            Event.title,
            Event.start_date,
            Event.end_date,
        )
        .join(Event, Event.id == Ticket.event_id)
        .where(Ticket.id == reissue_in.ticket_id)
    ).first()

    if not all_data:
        raise HTTPException(
            detail="This ticket does not exist",
            status_code=status.HTTP_404_NOT_FOUND
        )

    tkt, event_title, event_start_date, event_end_date = all_data

    if tkt.alread_used:
        raise HTTPException(
            detail="This ticket has already been used",
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    if datetime.now(timezone.utc) > event_end_date.astimezone(timezone.utc):
        raise HTTPException(
            detail="Cannot reissue ticket, event date has passed",
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    tkt.revoked = False

    tkt_history = TicketHistory(
        ticket_id=tkt.id,
        ticket_state=TicketStateEnum.REISSUED,
        performed_by=admin_user.id,
        reason=reissue_in.reason
    )

    session.add(tkt)
    session.add(tkt_history)

    try:
        session.commit()

        await request.app.state.redis.enqueue_job(
            "send_email_task",
            to_email=tkt.attendee_email,
            subject="Ticket Reissued",
            template_name="reissued_ticket.html",
            context={
                "firstname": tkt.attendee_firstname,
                "event_name": event_title,
                "event_date": datetime.strftime(event_start_date, DATETIME_FORMATER)
            },
            _queue_name="high_priority"
        )

        return {
            "detail": "Ticket reissued successfully."
        }

    except Exception as e:
        print(e)

        raise HTTPException(
            detail="Sorry, your request could not be processed right now",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        
