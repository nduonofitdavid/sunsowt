import hashlib
import hmac
import os
import secrets
import uuid

from datetime import UTC, datetime, timedelta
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

from sqlalchemy.exc import IntegrityError

from sqlmodel import select

from api.deps import (
    OptionalUserDep,
    SessionDep,
    get_current_user,
)

from api.lib.helpers import (
    generate_password,
    generate_username,
)

from core import security

from model import (
    BuyEventTicketIn,
    Event,
    Ticket,
    TicketPrice,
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

    transaction_reference = (
        f"event-{event.id}-{uuid.uuid4()}"
    )

    transaction = Transaction(
        user_id=(
            user_s.id
            if user_s else None
        ),
        event_id=event.id,
        ticket_type_id=ticket_type.id,
        price=ticket_price.price,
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

        metadata["guest"] = {
            "firstname": (
                buy_ticket_payload.firstname
            ),
            "lastname": (
                buy_ticket_payload.lastname
            ),
            "email": (
                buy_ticket_payload.email
            ),
        }

        customer_email = (
            buy_ticket_payload.email
        )

    else:

        customer_email = (
            user_s.email
        )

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

    verification = (
        paystack.Transaction.verify(
            reference=reference
        )
    )

    if not verification.status:

        transaction.transaction_status = (
            TransactionStatusEnum.FAILED
        )

        session.add(transaction)
        session.commit()

        raise HTTPException(
            detail=(
                "payment verification failed"
            ),
            status_code=(
                status.HTTP_400_BAD_REQUEST
            )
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


    expected_total_price = (
        transaction.price
        * transaction.ticket_count
    )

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

    ticket_firstname: str | None = None
    ticket_lastname: str | None = None

    try:

        user_obj = None

        if transaction.user_id:

            user_obj = session.get(
                User,
                transaction.user_id
            )

            if not user_obj:
                raise HTTPException(
                    detail="user not found",
                    status_code=(
                        status.HTTP_404_NOT_FOUND
                    )
                )

        else:

            metadata = verified_data.get(
                "metadata"
            )

            if not metadata:
                raise HTTPException(
                    detail="metadata missing",
                    status_code=(
                        status.HTTP_400_BAD_REQUEST
                    )
                )

            guest_data = metadata.get(
                "guest"
            )

            if not guest_data:
                raise HTTPException(
                    detail=(
                        "guest data missing"
                    ),
                    status_code=(
                        status.HTTP_400_BAD_REQUEST
                    )
                )

            existing_user = session.exec(
                select(User)
                .where(
                    User.email
                    == guest_data["email"]
                )
            ).first()

            if existing_user:
                user_obj = existing_user
                
            else:

                temporary_password = secrets.token_urlsafe(32)

                hashed_password = security.get_hashed_password(temporary_password)

                password_setup_token = secrets.token_urlsafe(64)

                hashed_setup_token = (
                    hashlib.sha256(
                        password_setup_token.encode()
                    ).hexdigest()
                )

                default_username = generate_username()

                user_obj = User(
                    firstname=(
                        guest_data["firstname"]
                    ),
                    lastname=(
                        guest_data["lastname"]
                    ),
                    username=(
                        default_username
                    ),
                    email=(
                        guest_data["email"]
                    ),
                    image_path=(
                        DEFAULT_IMAGE
                    ),
                    hashed_password=hashed_password,
                    password_setup_token=hashed_setup_token,
                    password_setup_token_expires_at=(
                        datetime.now(UTC) + timedelta(hours=1)
                    ),
                    password_is_set=False
                )
                ticket_firstname = guest_data['firstname']
                ticket_lastname = guest_data['lastname']

                session.add(user_obj)

                try:

                    session.commit()
                    session.refresh(user_obj)

                    setup_link = (
                        f"{FRONTEND_CALLBACK_URL}"
                        F"/auth/set-password"
                        f"?token={password_setup_token}"
                    )
                    email_context = {
                        "firstname": user_obj.firstname,
                        "lastname": user_obj.lastname,
                        "password_setup_link": setup_link
                    }

                    # set email with token for user to setup password
                    
                    await request.app.state.redis.enqueue_job(
                        "send_email_task",
                        to_email=user_obj.email,
                        subject="User password setup",
                        template_name="password_setup.html",
                        context=email_context,
                        _queue_name="high_priority"
                    )
                    

                except IntegrityError:

                    session.rollback()

                    user_obj = session.exec(
                        select(User)
                        .where(
                            User.email
                            == guest_data["email"]
                        )
                    ).first()

        ticket_type = session.get(
            TicketType,
            transaction.ticket_type_id
        )

        if not ticket_type:
            raise HTTPException(
                detail="ticket type not found",
                status_code=status.HTTP_404_NOT_FOUND
            )

        ticket = Ticket(
            event_id=transaction.event_id,
            ticket_type_id=(
                transaction.ticket_type_id
            ),
            ticket_type=ticket_type.name,
            user_id=user_obj.id,
            ticket_count=(
                transaction.ticket_count
            ),
            total_price=(
                expected_total_price
            ),
        )

        session.add(ticket)
        session.flush()

        transaction.ticket_id = ticket.id

        transaction.user_id = user_obj.id

        transaction.transaction_status = TransactionStatusEnum.SUCCESSFUL

        transaction.completed_at = datetime.now(UTC)

        session.add(transaction)

        session.commit()

        if not ticket_firstname:
            ticket_firstname = user_obj.firstname
        if not ticket_lastname:
            ticket_lastname = user_obj.lastname

        # generate ticket and send ticket now
        ticket_context = {
            "event_image": event_s.image_path,
            "event_title": event_s.title,
            "event_description": event_s.description,
            "event_date": event_s.start_date,
            "event_time": event_s.start_date.strftime("%H:%M:%S"),
            "event_location": event_s.location,
            "firstname": ticket_firstname,
            "lastname": ticket_lastname,
            "ticket_count": ticket.ticket_count,
            "ticket_class": ticket.ticket_type,
            "purchase_date": transaction.completed_at.strftime("%d/%m/%Y"),
        }

        print(ticket_context)

        await request.app.state.redis.enqueue_job(
            "send_email_task",
            to_email=user_obj.email,
            subject="Ticket Purchase",
            template_name="ticket_purchase.html",
            context=ticket_context,
            ticket_id=str(ticket.id),
            _queue_name="high_priority",
        )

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