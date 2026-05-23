import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from typing import Annotated

from model import BuyEventTicketIn, Event, Ticket, TicketPrice, TicketType, Transaction, User

from api.deps import SessionDep, get_current_user
from sqlmodel import select

import paystack
from dotenv import load_dotenv

import os

load_dotenv()

router = APIRouter(
    prefix='/tickets',
    tags=['tickets']
)

PAYSTACK_SECRET_KEY = os.getenv('PAYSTACK_TEST_SECRET')
CALLBACK_URL = os.getenv('FRONTEND_URL')

if not any(PAYSTACK_SECRET_KEY, CALLBACK_URL):
    raise Exception('Incomplete environment variables, check callback url or paystack key')

paystack.api_key=PAYSTACK_SECRET_KEY

@router.post('/buy-ticket')
async def purchase_ticket(
    session: SessionDep,
    user: Annotated[User, Depends(get_current_user)],
    buy_ticket_payload: BuyEventTicketIn
):

    verify_transaction_url = CALLBACK_URL + '/'

    today = datetime.now()
    
    event_s_id = session.exec(
        select(Event.id)
        .where(Event.id == buy_ticket_payload.event_id)
        .where(Event.is_active == True)
        .where(Event.end_date > today)
    ).first()

    if not event_s_id:
        raise HTTPException(
            detail="event not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    ticket_type = session.exec(
        select(TicketType)
        .where(
            TicketType.name.ilike(f"%{buy_ticket_payload.type}%")
        )
    ).first()

    if not ticket_type:
        raise HTTPException(
            detail="ticket type not found",
            status_code=status.HTTP_404_NOT_FOUND            
        )

    ticket_price_s = session.exec(
        select(TicketPrice.price)
        .where(TicketPrice.event_id == event_s_id)
        .where(
            TicketPrice.ticket_type_id == ticket_type.id
        )
    ).first()

    if not ticket_price_s:
        raise HTTPException(
            detail="ticket price not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
    

    #  calculating total ticket price

    total_ticket_price = ticket_price_s * buy_ticket_payload.count
    if int(total_ticket_price) <= 0:
        raise HTTPException(
            detail="sorry an unexpected error occured",
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    
    new_ticket = Ticket(
        event_id=event_s_id,
        ticket_type_id=ticket_type.id,
        ticket_type=ticket_type.name,
        user_id=user.id,
        ticket_count=buy_ticket_payload.count,
        total_price=total_ticket_price,
    )

    session.add(new_ticket)
    session.commit()
    session.refresh(new_ticket)

    # shift total price in kobo for paystack stuff
    total_ticket_price_in_kobo = total_ticket_price * 100
    
    transaction_reference = f"event-{event_s_id}-{uuid.uuid4().hex[:8]}"

    transaction_internal = Transaction(
        user_id=user.id,
        event_id=event_s_id,
        ticket_id=new_ticket.id,
        transaction_reference=transaction_reference,
        transaction_status='ongoing',
    )

    session.add(transaction_internal)
    session.commit()

    paystack_response = paystack.Transaction.initialize(
        email=user.email,
        amount=total_ticket_price_in_kobo,
        callback_url=verify_transaction_url,
        reference=transaction_reference
    )

    if not paystack_response.status:
        raise HTTPException(
            status_code=status.HTTP_408_REQUEST_TIMEOUT,
            detail="Sorry, could not process your payment right now, try again later, or contact customer support"
        )
    
    payment_url = paystack_response.data['authorization_url']

    return payment_url




    



