from datetime import datetime, timezone
from typing import Annotated
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import JSONResponse
from sqlmodel import select

from api.deps import SessionDep, get_current_user
from api.lib.helpers import upload_image_to_cloudinary, generate_ticket_context
from core.security import get_hashed_password
from crud import authenticate
from model import Event, Ticket, TicketType, Transaction, TransactionStatusEnum, User

router = APIRouter(
    prefix='/users',
    tags=['users']
)



@router.get('/my-tickets')
async def get_user_ticket(
    session: SessionDep, 
    user: Annotated[User, Depends(get_current_user)],
    event_title: str | None = None,
    ticket_type: str | None = None,
    offset: int = 0,
    limit: int = Query(default=100, le=100)
):
    
    query = (
        select(
            Ticket,
            Event.title,
            Event.image_path,
            Event.location,
            Event.start_date,
            Event.end_date,
        )
        .join(Event, Event.id == Ticket.event_id)
        .where(Ticket.user_id == user.id)
    )

    if event_title:
        query = query.where(
            Event.title.ilike(f"%{event_title}%")
        )

    if ticket_type:
        query = query.where(
            Ticket.ticket_type.ilike(f"%{ticket_type}%")
        )
    
    tickets = session.exec(
        query
        .offset(offset)
        .limit(limit)
    ).all()

    results = []

    for (
        ticket,
        event_title,
        image_path,
        location,
        start_date,
        end_date,
    ) in tickets:
        
        results.append({
            "ticket_id": str(ticket.id),
            "event_id": str(ticket.event_id),
            "event_title": event_title,
            "event_image": image_path,
            "location": location,
            "ticket_type": ticket.ticket_type,
            "ticket_count": ticket.ticket_count,
            "total_price": ticket.total_price,
            "date_created": ticket.date_created.isoformat(),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        })

    return JSONResponse(
        content={
            "count": len(results),
            "tickets": results
        },
        status_code=status.HTTP_200_OK
    )

async def get_user_transactions(
    session: SessionDep,
    user: Annotated[User, Depends(get_current_user)],
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    transaction_reference: str | None = None,
    transaction_status: int | None = None,
    offset: int=0,
    limit: int = Query(default=100, le=100),
):
    query = (
        select(
            Transaction,
            Event.title,
            TicketType.name,
        )
        .join(Event, Event.id == Transaction.event_id)
        .join(TicketType, TicketType.id == Transaction.ticket_type_id)
        .where(Transaction.user_id == user.id)
    )

    if start_date:
        start_date_utc = start_date.astimezone(timezone.utc)
        query = query.where(
            Transaction.created_at >= start_date_utc
        )
    
    if end_date:
        end_date_utc = end_date.astimezone(timezone.utc)
        query = query.where(
            Transaction.created_at <= end_date_utc
        )
    
    if transaction_reference:
        query = query.where(
            Transaction.transaction_reference == transaction_reference
        )
    
    if transaction_status:
        try:
            transaction_status_enum = TransactionStatusEnum(transaction_status)
            query = query.where(
                Transaction.transaction_status == transaction_status_enum
            )
        except ValueError:
            raise HTTPException(
                detail=f"invalid transaction status {transaction_status}",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
    transactions = session.exec(
        query
        .offset(offset)
        .limit(limit)
    ).all()

    results = [
        {
            "transaction_id": str(transaction.id),
            "event_title": event_title,
            "ticket_type": ticket_type_name,
            "ticket_count": transaction.ticket_count,
            "unit_price": transaction.unit_price,
            "total_price": transaction.total_price,
            "transaction_reference": transaction.transaction_reference,
            "transaction_status": transaction.transaction_status
            
        }
        for transaction, event_title, ticket_type_name in transactions
    ]


    return JSONResponse(
        content={
            "count": len(results),
            "transactions": results
        }
    )


@router.post('/resend-ticket')
async def resend_ticket_user(
    request: Request,
    session: SessionDep,
    user: Annotated[User, Depends(get_current_user)],
    ticket_id: uuid.UUID
):
    all_data = session.exec(
        select(
            Ticket, 
            Event,
            Transaction.completed_at,
        )
        .join(Event, Event.id == Ticket.event_id)
        .join(Transaction, Transaction.id == Ticket.transaction_id)
        .where(Ticket.id == ticket_id)
        .where(Ticket.user_id == user.id)
    ).first()

    if not all_data:
        raise HTTPException(
            detail="The ticket was not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    tkt, event, tran_completed_at = all_data

    if tkt.revoked:
        raise HTTPException(
            detail="This ticket has been revoked",
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    if tkt.alread_used:
        raise HTTPException(
            detail="This ticket has already been used, and cannot be sent again",
            status_code=status.HTTP_403_FORBIDDEN
        )

    tkt_ctx = generate_ticket_context(
        event.image_path,
        event.title,
        event.description,
        event.start_date,
        event.start_date,
        event.location,
        tkt.attendee_firstname,
        tkt.attendee_lastname,
        tkt.ticket_type,
        tran_completed_at
    )

    await request.app.state.redis.enqueue_job(
        "send_email_task",
        to_email=tkt.attendee_email,
        subject="Ticket Email Resend",
        template_name="ticket_purchase.html",
        context=tkt_ctx,
        ticket_id=str(tkt.id),
        _queue_name="high_priority",
    )

    return {
        "detail": "Ticket resent successfully, check your email."
    }


# profile


@router.put('/edit-profile')
async def edit_user_profile(
    session: SessionDep, 
    user: Annotated[User, Depends(get_current_user)], 
    firstname: str = Form(...), 
    lastname: str = Form(...), 
    old_password: str | None = Form(None), 
    new_password: str | None = Form(None),
    profile_image: UploadFile | None = File(None)
):
    user_stored = session.exec(
        select(User)
        .where(User.email == user.email)
    ).first()

    if not user_stored:
        raise HTTPException(
            detail="sorry user not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    if new_password and old_password:

        if not await authenticate(session=session, email=user.email,password=old_password):
            
            raise HTTPException(
                detail='sorry your old password did not match',
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        new_password_hashed = get_hashed_password(new_password)
        user_stored.hashed_password = new_password_hashed

    user_stored.firstname = firstname
    user_stored.lastname = lastname
    

    if profile_image:
        n_profile_image= await profile_image.read()
        cloud_image_path = await upload_image_to_cloudinary(n_profile_image, user_stored.firstname, user_stored.lastname)
        if not cloud_image_path:
            raise HTTPException(
                detail='Sorry an error occured when uploading your profile picture',
                status_code=status.HTTP_408_REQUEST_TIMEOUT
            )
        
        user_stored.image_path = cloud_image_path
    
    session.add(user_stored)
    session.commit()

    return JSONResponse({'message': 'successful'}, status_code=status.HTTP_200_OK)
