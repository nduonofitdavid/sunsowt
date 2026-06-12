import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Request, status

from fastapi.exceptions import HTTPException
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import EmailStr
from sqlmodel import select

from ..deps import SessionDep, get_current_user
from ..lib.helpers import generate_username
import crud
from core import security

from model import SetPasswordIn, Token, User, UserIn, UserOut

from sqlalchemy.exc import IntegrityError

import os

from dotenv import load_dotenv

load_dotenv()

FRONTEND_URL = os.getenv('FRONTEND_URL')
if not all([
    FRONTEND_URL
]):
    raise Exception("Incomplete environment variables")

router = APIRouter(
    prefix='/auth',
    tags=['auth']
)


@router.post('/login/access-token')
async def login(
        request: Request,
        session: SessionDep, 
        form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
    ) -> Token:
    user = await crud.authenticate(
        session=session, email=form_data.username, password=form_data.password
    )

    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Incorrect username or password')
    
    if user.is_disabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sorry you cannot login, you have been disabled."
        )
    
    data = {
        "sub": str(user.id)
    }

    device = request.headers.get("user-agent")
    if not device:
        device = "Could not be determined"

    DATETIME_FORMATER = "%A, %B %d, %Y at %H:%M:%S"

    time = datetime.now(timezone.utc)
    time_format = time.strftime(DATETIME_FORMATER)

    await request.app.state.redis.enqueue_job(
        "send_email_task",
        to_email=user.email,
        subject="Login detected",
        template_name="login.html",
        context={
            "device": device,
            "date": time_format
        },
        _queue_name="high_priority"
    )

    return Token(
        access_token=security.create_access_token(data=data)
    )


@router.post('/login/test-token', response_model=UserOut)
async def read_me(current_user: Annotated[UserOut, Depends(get_current_user)]):
    return current_user

@router.post('/sign-up')
async def sign_up(
    request: Request,
    session: SessionDep, 
    user: UserIn
):

    hashed_password = security.get_hashed_password(user.password)
    user_in_db = session.exec(select(User).where(User.email == user.email)).first()

    if user_in_db:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email has already been taken."
        )
    
    del user_in_db
    default_image = 'https://placehold.co/100x100'

    auto_username = generate_username()

    user_to_commit = User(
        firstname=user.firstname, 
        lastname=user.lastname, 
        username=auto_username, 
        email=user.email, 
        hashed_password=hashed_password, 
        image_path=default_image,
        password_is_set=True
    )
    try:
        session.add(user_to_commit)
        session.commit()
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email has already been taken"
        )
    except Exception as e:
        print(e)
        raise HTTPException(
            detail="sorry an error occured try again later",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
    login_url = FRONTEND_URL + '/auth/login' # type: ignore

    context = {
        "first_name": user.firstname,
        "last_name": user.lastname,
        "login_url": login_url
    }

    await request.app.state.redis.enqueue_job(
        "send_email_task",
        to_email=user.email,
        subject="Account Creation",
        template_name="account_creation.html",
        context=context,
        _queue_name="high_priority"
    )

    message = {"message": "Successful"}

    return JSONResponse(content=message, status_code=status.HTTP_201_CREATED)

@router.post("/reset-password")
async def reset_user_password(
    request: Request,
    session: SessionDep,
    email: EmailStr
):
    user = session.exec(
        select(User)
        .where(User.email == email)
    ).first()

    if not user:
        raise HTTPException(
            detail="No account with the provided email found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    password_setup_token = secrets.token_urlsafe(64)

    hashed_setup_token = hashlib.sha256(
        password_setup_token.encode()
    ).hexdigest()

    user.password_setup_token=hashed_setup_token
    user.password_setup_token_expires_at=(
        datetime.now(UTC) + timedelta(hours=1)
    )

    session.add(user)
    session.commit()

    reset_url = FRONTEND_URL + '/auth/password-reset' # type: ignore

    device = request.headers.get("user-agent")
    if not device:
        device = "Could not be determined"

    DATETIME_FORMATER = "%A, %B %d, %Y at %H:%M:%S"

    time = datetime.now(timezone.utc)
    time_format = time.strftime(DATETIME_FORMATER)

    await request.app.state.redis.enqueue_job(
        "send_email_task",
        to_email=user.email,
        subject="Password Reset",
        template_name="password_reset.html",
        context={
            "device": device,
            "date": time_format,
            "firstname": user.firstname,
            "reset_url": reset_url,
        },
        _queue_name="high_priority"
    )

    return {
        "detail": "A password reset link has been sent to the provided email, check your email"
    }





@router.post("/setup-password")
async def set_user_password(
    request: Request,
    session: SessionDep,
    payload: SetPasswordIn
): 
    
    hashed_token = hashlib.sha256(
        payload.token.encode()
    ).hexdigest()

    user = session.exec(
        select(User)
        .where(User.password_setup_token == hashed_token)
    ).first()

    if not user:
        raise HTTPException(
            detail="invalid token",
            status_code=status.HTTP_400_BAD_REQUEST
        )   
    
    if not user.password_setup_token_expires_at:
        raise HTTPException(
            detail="invalid token",
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    if datetime.now(UTC) > user.password_setup_token_expires_at:
        raise HTTPException(
            detail="token expired",
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    user.hashed_password = security.get_hashed_password(payload.password)

    user.password_setup_token = None
    user.password_setup_token_expires_at = None 
    user.password_is_set = True

    try:
        session.add(user)
        session.commit()

        device = request.headers.get("user-agent")
        if not device:
            device = "Could not be determined"

        DATETIME_FORMATER = "%A, %B %d, %Y at %H:%M:%S"

        time = datetime.now(timezone.utc)
        time_format = time.strftime(DATETIME_FORMATER)
        login_url = FRONTEND_URL + '/auth/login' # type: ignore

        context = {
            "firstname": user.firstname,
            "device": device,
            "reset_time": time_format,
            "login_url": login_url,
            "current_year": time.year
        }

        await request.app.state.redis.enqueue_job(
            "send_email_task",
            to_email=user.email,
            subject="Password reset Successful",
            template_name="password_setup_successful.html",
            context=context,
            _queue_name="high_priority"
        )

    except Exception as e:
        print(e)
        raise HTTPException(
            detail="sorry an error occured, try again later",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    return {
        "message": "password retset successful"
    }