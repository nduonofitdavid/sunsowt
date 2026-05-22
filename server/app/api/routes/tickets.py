import uuid

from fastapi import APIRouter

from api.deps import SessionDep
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
paystack.api_key=PAYSTACK_SECRET_KEY
CALLBACK_URL = os.getenv('FRONTEND_URL')


@router.post('/buy-ticket/{event_id}')
async def purchase_ticket(
    session: SessionDep,
    event_id: uuid.UUID
):
    ...