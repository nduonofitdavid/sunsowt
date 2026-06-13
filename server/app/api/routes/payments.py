import hashlib
import hmac
import os
import secrets
import uuid

from datetime import UTC, datetime, timedelta, timezone
from typing import Annotated

import paystack

from dotenv import load_dotenv

from fastapi import (
    APIRouter,
    Depends,
    Header,
    HTTPException,
    Request,
    status,
)

from pydantic import EmailStr
from sqlalchemy.exc import IntegrityError

from sqlmodel import select

from api.deps import (
    OptionalUserDep,
    SessionDep,
    get_current_user,
)

from api.lib.helpers import (
    generate_password,
    generate_ticket_context,
    generate_username,
)

from core import security

from model import (
    BuyEventTicketIn,
    Event,
    Ticket,
    TicketHistory,
    TicketPrice,
    TicketStateEnum,
    TicketType,
    Transaction,
    TransactionStatusEnum,
    User,
)

load_dotenv()

router = APIRouter(
    prefix="/payments",
    tags=["payments"]
)

PAYSTACK_SECRET_KEY = os.getenv(
    "PAYSTACK_TEST_SECRET"
)

FRONTEND_CALLBACK_URL = os.getenv(
    "FRONTEND_URL"
)

DEFAULT_IMAGE = (
    "https://placehold.co/100x100"
)

if not all([
    PAYSTACK_SECRET_KEY,
    FRONTEND_CALLBACK_URL
]):
    raise Exception(
        "Incomplete environment variables"
    )

paystack.api_key = PAYSTACK_SECRET_KEY


@router.post("/buy-ticket")
async def purchase_ticket(
    session: SessionDep,
    buy_ticket_payload: BuyEventTicketIn,
    user_s: OptionalUserDep
):

    today = datetime.now(UTC)

    event = session.exec(
        select(Event)
        .where(Event.id == buy_ticket_payload.event_id)
        .where(Event.is_active == True)
        .where(Event.end_date > today)
    ).first()

    if not event:
        raise HTTPException(
            detail="event not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    ticket_type = session.exec(
        select(TicketType)
        .where(
            TicketType.name.ilike(
                buy_ticket_payload.type.strip()
            )
        )
    ).first()

    if not ticket_type:
        raise HTTPException(
            detail="ticket type not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    ticket_price = session.exec(
        select(TicketPrice)
        .where(
            TicketPrice.event_id == event.id
        )
        .where(
            TicketPrice.ticket_type_id == ticket_type.id
        )
    ).first()

    if not ticket_price:
        raise HTTPException(
            detail="ticket pricing unavailable",
            status_code=status.HTTP_404_NOT_FOUND
        )

    if buy_ticket_payload.count <= 0:
        raise HTTPException(
            detail="invalid ticket quantity",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    if isinstance(buy_ticket_payload.email, list) and buy_ticket_payload.count != len(buy_ticket_payload.email):
        raise HTTPException(
            detail="conflict between ticket count and number of emails provided",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    total_price = (
        ticket_price.price
        * buy_ticket_payload.count
    )

    if total_price <= 0:
        raise HTTPException(
            detail="invalid payment amount",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    total_price_in_kobo = int(
        total_price * 100
    )

    transaction_reference = f"event-{event.id}-{uuid.uuid4()}"

    transaction = Transaction(
        user_id=(
            user_s.id
            if user_s else None
        ),
        event_id=event.id,

        buyer_firstname=buy_ticket_payload.firstname,
        buyer_lastname=buy_ticket_payload.lastname,
        buyer_email=buy_ticket_payload.email[0] if isinstance(buy_ticket_payload.email, list) else buy_ticket_payload.email,

        ticket_type_id=ticket_type.id,
        ticket_type=ticket_type.name,

        unit_price = ticket_price.price,
        total_price=total_price,
        ticket_count=buy_ticket_payload.count,

        transaction_reference=(
            transaction_reference
        ),
        transaction_status=(
            TransactionStatusEnum.ONGOING
        ),
    )

    session.add(transaction)
    session.commit()
    session.refresh(transaction)

    callback_url = (
        f"{FRONTEND_CALLBACK_URL}"
        f"/payment/verify"
        f"?reference={transaction_reference}"
    )

    metadata = {}
    

    if not user_s:

        customer_email = buy_ticket_payload.email[0] if isinstance(buy_ticket_payload.email, list) else buy_ticket_payload.email
        attendee_email = buy_ticket_payload.email

        metadata["buyer"] = {
            "firstname": buy_ticket_payload.firstname,
            "lastname": buy_ticket_payload.lastname,
            "email": customer_email,
            "type": "guest"
        }

        metadata["attendee"] = {
            "firstname": buy_ticket_payload.firstname,
            "lastname": buy_ticket_payload.lastname,
            "email": attendee_email
        }

    else:

        customer_email = user_s.email
        attendee_email = buy_ticket_payload.email

        metadata["buyer"] = {
            "firstname": getattr(user_s, "firstname", None),
            "lastname": getattr(user_s, "lastname", None),
            "email": customer_email,
            "type": "authenticated"
        }

        metadata["attendee"] = {
            "firstname": buy_ticket_payload.firstname,
            "lastname": buy_ticket_payload.lastname,
            "email": attendee_email
        }
    print("customer email: ", customer_email)
    try:

        paystack_response = (
            paystack.Transaction.initialize(
                email=customer_email,
                amount=total_price_in_kobo,
                callback_url=callback_url,
                reference=transaction_reference,
                metadata=metadata
            )
        )

        if not paystack_response.status:

            transaction.transaction_status = (
                TransactionStatusEnum.FAILED
            )

            session.add(transaction)
            session.commit()

            raise HTTPException(
                detail=(
                    "could not initialize payment"
                ),
                status_code=(
                    status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            )

        return {
            "payment_url": (
                paystack_response
                .data["authorization_url"]
            ),
            "reference": (
                transaction_reference
            )
        }

    except HTTPException:
        raise

    except Exception as e:

        transaction.transaction_status = (
            TransactionStatusEnum.FAILED
        )

        session.add(transaction)
        session.commit()

        raise HTTPException(
            detail=(
                f"payment initialization "
                f"failed: {str(e)}"
            ),
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        )


@router.post("/webhook")
async def verify_payment_with_paystack(
    request: Request,
    session: SessionDep,
    x_paystack_signature: str = Header(
        default=None
    ),
):

    raw_body = await request.body()
    # print(raw_body)
    # print(x_paystack_signature)

    computed_signature = hmac.new(
        PAYSTACK_SECRET_KEY.encode(),
        raw_body,
        hashlib.sha512
    ).hexdigest()

    if not hmac.compare_digest(
        computed_signature,
        x_paystack_signature or ""
    ):
        raise HTTPException(
            detail="invalid webhook signature",
            status_code=(
                status.HTTP_401_UNAUTHORIZED
            )
        )

    payload = await request.json()

    event_type = payload.get(
        "event"
    )

    if event_type != "charge.success":
        return {
            "message": "event ignored"
        }

    data = payload.get("data")

    if not data:
        raise HTTPException(
            detail="invalid webhook payload",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    reference = data.get(
        "reference"
    )

    if not reference:
        raise HTTPException(
            detail=(
                "transaction reference missing"
            ),
            status_code=(
                status.HTTP_400_BAD_REQUEST
            )
        )

    transaction = session.exec(
        select(Transaction)
        .where(
            Transaction.transaction_reference
            == reference
        )
    ).first()

    if not transaction:
        raise HTTPException(
            detail="transaction not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    event_s = session.exec(
        select(Event)
        .where(Event.id == transaction.event_id)
    ).first()

    if not event_s:
        raise HTTPException(
            detail="sorry event not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
        
        

    # idempotency protection
    if (
        transaction.transaction_status
        == TransactionStatusEnum.SUCCESSFUL
    ):
        return {
            "message": (
                "transaction already processed"
            )
        }

    verification = paystack.Transaction.verify(
            reference=reference
        )
    

    if not verification.status:

        transaction.transaction_status = TransactionStatusEnum.FAILED

        session.add(transaction)
        session.commit()

        raise HTTPException(
            detail="payment verification failed",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    verified_data = verification.data

    paystack_status = verified_data.get(
        "status"
    )

    if paystack_status == "success":
        pass

    elif paystack_status in [
        "failed",
        "abandoned",
        "reversed",
    ]:

        transaction.transaction_status = (
            TransactionStatusEnum.FAILED
        )

        session.add(transaction)
        session.commit()

        return {
            "message": "payment failed"
        }

    else:
        transaction.transaction_status = TransactionStatusEnum.ONGOING

        session.add(transaction)
        session.commit()

        return {
            "message": "payment still processing"
        }


    currency = verified_data.get(
        "currency"
    )


    if currency != "NGN":

        transaction.transaction_status = (
            TransactionStatusEnum.FAILED
        )

        session.add(transaction)
        session.commit()

        raise HTTPException(
            detail="invalid currency",
            status_code=status.HTTP_400_BAD_REQUEST
        )


    expected_total_price = transaction.unit_price * transaction.ticket_count

    expected_amount_in_kobo = int(
        expected_total_price * 100
    )

    verified_amount = verified_data.get(
        "amount"
    )

    if (
        verified_amount
        != expected_amount_in_kobo
    ):

        transaction.transaction_status = (
            TransactionStatusEnum.FAILED
        )

        session.add(transaction)
        session.commit()

        raise HTTPException(
            detail="payment amount mismatch",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    metadata = verified_data.get('metadata')

    if not metadata:
        raise HTTPException(
            detail="Metadata missing",
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    buyer = metadata.get('buyer')
    attendee = metadata.get('attendee')

    if not all([buyer, attendee]):
        raise HTTPException(
            detail="Incomplete metadata",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    

    ticket_type = session.get(
        TicketType,
        transaction.ticket_type_id
    )


    if not ticket_type:
        raise HTTPException(
            detail="ticket type not found",
            status_code=status.HTTP_404_NOT_FOUND
        )
    


    try:
        user_s_id = session.exec(
            select(User.id)
            .where(User.email == buyer['email'])
        ).first()
        
        user_s_id = user_s_id if user_s_id else transaction.user_id


        tickets_arr: list[Ticket] = []
        single_tkt: Ticket | None = None


        if isinstance(attendee['email'], list):
            for email in attendee['email']:
                
                tickets_arr.append(Ticket(
                    event_id=transaction.event_id,
                    transaction_id=transaction.id,
                    ticket_type_id=(
                        transaction.ticket_type_id
                    ),
                    ticket_type=ticket_type.name,
                    user_id=user_s_id,
                    attendee_firstname=attendee['firstname'],
                    attendee_lastname=attendee['lastname'],
                    attendee_email=email
                ))

            for tkt in tickets_arr:
                session.add(tkt)


        
        else:
            single_tkt = Ticket(
                event_id=transaction.event_id,
                transaction_id=transaction.id,
                ticket_type_id=(
                    transaction.ticket_type_id
                ),
                ticket_type=ticket_type.name,
                user_id=user_s_id,
                attendee_firstname=attendee['firstname'],
                attendee_lastname=attendee['lastname'],
                attendee_email=attendee['email']
            )

            session.add(single_tkt)

        transaction.transaction_status = TransactionStatusEnum.SUCCESSFUL

        transaction.completed_at = datetime.now(UTC)

        session.add(transaction)

        session.flush()

        if tickets_arr:
            for tkt in tickets_arr:

                # add transaction history
                tkt_h_obj = (
                    TicketHistory(
                        ticket_id=tkt.id,
                        ticket_state=TicketStateEnum.ISSUED,
                        performed_at=datetime.now(timezone.utc),
                        reason="ticket purchase successful"
                    )
                )

                session.add(tkt_h_obj)

                # send email

                ticket_context = generate_ticket_context(
                    event_s.image_path,
                    event_s.title,
                    event_s.description,
                    event_s.start_date,
                    event_s.start_date,
                    event_s.location,
                    tkt.attendee_firstname,
                    tkt.attendee_lastname,
                    tkt.ticket_type,
                    transaction.completed_at
                )

                await request.app.state.redis.enqueue_job(
                    "send_email_task",
                    to_email=tkt.attendee_email,
                    subject="Ticket Purchase",
                    template_name="ticket_purchase.html",
                    context=ticket_context,
                    ticket_id=str(tkt.id),
                    _queue_name="high_priority",
                )
        else:
            if single_tkt:

                single_tkt_history = TicketHistory(
                    ticket_id=single_tkt.id,
                    ticket_state=TicketStateEnum.ISSUED,
                    performed_at=datetime.now(timezone.utc)
                )

                session.add(single_tkt_history)

                #  send ticket email

                ticket_context = generate_ticket_context(
                    event_s.image_path,
                    event_s.title,
                    event_s.description,
                    event_s.start_date,
                    event_s.start_date,
                    event_s.location,
                    single_tkt.attendee_firstname,
                    single_tkt.attendee_lastname,
                    single_tkt.ticket_type,
                    transaction.completed_at
                )

                await request.app.state.redis.enqueue_job(
                    "send_email_task",
                    to_email=single_tkt.attendee_email,
                    subject="Ticket Purchase",
                    template_name="ticket_purchase.html",
                    context=ticket_context,
                    ticket_id=str(single_tkt.id),
                    _queue_name="high_priority",
                )
        
        session.commit()

        return {
            "message": "payment verified"
        }

    except IntegrityError:

        session.rollback()

        return {
            "message": (
                "ticket already exists"
            )
        }

    except HTTPException:
        raise

    except Exception as e:

        session.rollback()
        print(e)
        
        raise HTTPException(
            detail=(
                f"payment verification "
                f"failed: {str(e)}"
            ),
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        )


@router.get("/verify/{reference}")
async def verify_payment_user(
    session: SessionDep,
    reference: str
):

    transaction = session.exec(
        select(Transaction)
        .where(
            Transaction.transaction_reference
            == reference
        )
    ).first()

    if not transaction:
        raise HTTPException(
            detail=(
                "no transaction exists "
                "for the provided reference"
            ),
            status_code=(
                status.HTTP_404_NOT_FOUND
            )
        )
    created_at = transaction.created_at

    if created_at.tzinfo is None:
        created_at = created_at.replace(
            tzinfo=UTC
        )

    transaction_age = datetime.now(UTC) - created_at

    if transaction_age > timedelta(hours=24):
        raise HTTPException(
            detail="transaction verification expired",
            status_code=status.HTTP_410_GONE
        )


    if transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL:
        return {
            "status": "success",
            "message": (
                "transaction successful"
            )
        }

    elif transaction.transaction_status == TransactionStatusEnum.FAILED:
        return {
            "status": "failed",
            "message": "transaction failed"
        }

    return {
        "status": "ongoing",
        "message": "transaction ongoing"
    }