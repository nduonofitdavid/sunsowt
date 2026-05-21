from typing import Annotated

from fastapi import APIRouter, Depends

from api.deps import SessionDep, get_current_user
from model import User

router = APIRouter(
    prefix='/users',
    tags=['users']
)

@router.get('/my-tickets')
async def get_user_ticket(session: SessionDep, user: Annotated[User, Depends(get_current_user)], trxref: str | None = None, reference: str | None = None):
    ...