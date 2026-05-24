import os
import uuid
import hashlib
import hmac

from datetime import datetime, UTC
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

from api.deps import SessionDep, get_current_user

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

CALLBACK_URL = os.getenv(
    "BACKEND_URL"
)

if not all([
    PAYSTACK_SECRET_KEY,
    CALLBACK_URL
]):
    raise Exception(
        "Incomplete environment variables"
    )

paystack.api_key = PAYSTACK_SECRET_KEY


@router.post("/buy-ticket")
async def purchase_ticket(
    session: SessionDep,
    user: Annotated[
        User,
        Depends(get_current_user)
    ],
    buy_ticket_payload: BuyEventTicketIn
):

    today = datetime.now(UTC)

    verify_transaction_url = f"{CALLBACK_URL}/payment/verify"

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
            TicketType.name == buy_ticket_payload.type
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

    total_price_in_kobo = (
        total_price * 100
    )

    transaction_reference = (
        f"event-"
        f"{event.id}-"
        f"{uuid.uuid4().hex[:10]}"
    )

    transaction = Transaction(
        user_id=user.id,
        event_id=event.id,
        transaction_reference=(
            transaction_reference
        ),
        transaction_status=(
            TransactionStatusEnum.ONGOING
        ),
    )

    try:

        paystack_response = (
            paystack.Transaction.initialize(
                email=user.email,
                amount=total_price_in_kobo,
                callback_url=verify_transaction_url,
                reference=transaction_reference,
                metadata={
                    "event_id": str(event.id),
                    "ticket_type_id": str(ticket_type.id),
                    "ticket_type": (ticket_type.name),
                    "ticket_count": (buy_ticket_payload.count),
                    "user_id": str(user.id),
                }
            )
        )

        if not paystack_response.status:
            raise HTTPException(
                detail=("could not initialize payment"),
                status_code=status.HTTP_400_BAD_REQUEST
            )

        session.add(transaction)
        session.commit()

        return {
            "payment_url": paystack_response.data["authorization_url"],
            "reference": transaction_reference
        }

    except HTTPException:
        raise

    except Exception as e:

        session.rollback()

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

    computed_signature = hmac.new(
        PAYSTACK_SECRET_KEY.encode(),
        raw_body,
        hashlib.sha512
    ).hexdigest()

    if computed_signature != x_paystack_signature:
        raise HTTPException(
            detail="invalid webhook signature",
            status_code=(
                status.HTTP_401_UNAUTHORIZED
            )
        )

    payload = await request.json()

    event_type = payload.get("event")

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

    reference = data.get("reference")

    if not reference:
        raise HTTPException(
            detail="transaction reference missing",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    transaction = session.exec(
        select(Transaction)
        .where(
            Transaction
            .transaction_reference == reference
        )
    ).first()

    if not transaction:
        raise HTTPException(
            detail="transaction not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    # idempotency protection
    if transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL:
        return {
            "message": "transaction already processed"
        }

    verification = (
        paystack.Transaction.verify(
            reference=reference
        )
    )

    if not verification.status:
        raise HTTPException(
            detail="payment verification failed",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    verified_data = verification.data

    paystack_status = verified_data.get("status")

    if paystack_status != "success":

        transaction.transaction_status = TransactionStatusEnum.FAILED

        session.add(transaction)
        session.commit()

        return {
            "message":"payment not successful"
        }

    metadata = verified_data.get("metadata")

    if not metadata:
        raise HTTPException(
            detail="metadata missing",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    # validate pricing from DB
    ticket_price = session.exec(
        select(TicketPrice)
        .where(TicketPrice.event_id == metadata["event_id"])
        .where(TicketPrice.ticket_type_id == metadata["ticket_type_id"])
    ).first()

    if not ticket_price:
        raise HTTPException(
            detail=(
                "ticket pricing not found"
            ),
            status_code=(
                status.HTTP_404_NOT_FOUND
            )
        )

    expected_total_price = ticket_price.price * metadata["ticket_count"]

    expected_amount_in_kobo = expected_total_price * 100

    verified_amount = verified_data.get("amount")

    if verified_amount != expected_amount_in_kobo:
        raise HTTPException(
            detail="payment amount mismatch",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    try:

        ticket = Ticket(
            event_id=metadata["event_id"],
            ticket_type_id=metadata["ticket_type_id"],
            ticket_type=metadata["ticket_type"],
            user_id=metadata["user_id"],
            ticket_count=metadata["ticket_count"],
            total_price=expected_total_price,
        )

        session.add(ticket)
        session.flush()

        transaction.ticket_id = ticket.id

        transaction.transaction_status = TransactionStatusEnum.SUCCESSFUL

        transaction.completed_at = datetime.now(UTC)

        session.add(transaction)

        session.commit()

        return {
            "message": "payment verified"
        }

    except IntegrityError:

        session.rollback()

        return {
            "message": "ticket already exists"
        }

    except Exception as e:

        session.rollback()

        raise HTTPException(
            detail=f"payment verification "f"failed: {str(e)}",
            status_code=(
                status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        )
    

@router.get('/verify/{reference}')
async def verify_payment_user(
    session: SessionDep,
    user: Annotated[User, Depends(get_current_user)],
    reference: str
):
    transaction = session.exec(
        select(Transaction)
        .where(Transaction.transaction_reference == reference)
    ).first()

    if not transaction:
        raise HTTPException(
            detail="no transaction exists for the provided reference",
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    if transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL:
        return {
            "status": "success",
            "message": "transaction successful"
        }

    elif transaction.transaction_status == TransactionStatusEnum.FAILED:
        return {
            "status": "failed",
            "message": "transaction failed"
        }
    else:
        return {
            "status": "ongoing",
            "message": "transaction ongoing"
        }