import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, status

from fastapi.exceptions import HTTPException
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm

from ..deps import SessionDep, get_current_user
import crud
from core import security

from model import Token, UserOut

router = APIRouter(
    prefix='/auth',
    tags=['auth']
)

@router.post('/login/access-token')
async def login(
        session: SessionDep, form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
    ) -> Token:
    user = await crud.authenticate(
        session=session, email=form_data.username, password=form_data.password
    )
    if not user:
        raise HTTPException(status_code=400, detail='Incorrect username or password')
    data = {
        "sub": str(user.id)
    }
    return Token(
        access_token=security.create_access_token(data=data)
    )

@router.post('/login/test-token', response_model=UserOut)
async def read_me(current_user: Annotated[UserOut, Depends(get_current_user)]):
    return current_user