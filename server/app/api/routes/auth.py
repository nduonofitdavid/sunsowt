"""Registration, login, and single-use password recovery."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlmodel import select
from starlette.concurrency import run_in_threadpool

from app import crud
from app.api.deps import CurrentUser, SessionDep
from app.api.lib.helpers import generate_username
from app.core import security
from app.core.config import settings
from app.core.datetime import as_utc
from app.core.rate_limit import limiter
from app.crud import get_user
from app.model import PasswordResetIn, SetPasswordIn, Token, User, UserIn, UserOut
from app.services.notifications import ensure_notifications_configured, queue_email

router = APIRouter(prefix="/auth", tags=["auth"])
_RESET_MESSAGE = "If an eligible account exists, a password reset link will be emailed."


def _queue_optional_email(session: SessionDep, **kwargs) -> None:
  """Core account actions remain available when optional email is disabled."""
  try:
    queue_email(session=session, **kwargs)
  except HTTPException as exc:
    if exc.status_code != status.HTTP_503_SERVICE_UNAVAILABLE:
      raise


def _request_details(request: Request) -> dict[str, str]:
  return {
    "device": request.headers.get("user-agent", "Unknown device")[:512],
    "date": datetime.now(UTC).strftime("%A, %B %d, %Y at %H:%M:%S UTC"),
  }


def _complete_login(session: SessionDep, user: User, version: int, old_hash: str, new_hash: str, request_details: dict[str, str]) -> Token:
  user_id = user.id
  result = session.execute(
    update(User)
    .where(
      User.id == user_id,
      User.auth_version == version,
      User.hashed_password == old_hash,
      User.is_disabled.is_(False),
      User.password_is_set.is_(True),
    )
    .values(hashed_password=new_hash)
    .execution_options(synchronize_session=False),
  )

  if result.rowcount != 1:
    session.rollback()
    raise HTTPException(401, "Incorrect email or password", headers={"WWW-Authenticate": "Bearer"})

  _queue_optional_email(
    session,
    to_email=user.email,
    subject="Login detected",
    template_name="login.html",
    context={**request_details, "firstname": user.firstname},
  )

  session.commit()
  return Token(access_token=security.create_access_token({"sub": str(user_id), "ver": version}))


@router.post("/login/access-token", response_model=Token)
@limiter.limit("10/minute")
async def login(request: Request, response: Response, session: SessionDep, form_data: Annotated[OAuth2PasswordRequestForm, Depends()]) -> Token:
  user = await crud.authenticate(
    session=session, email=form_data.username, password=form_data.password
  )
  if user is None:
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail="Incorrect email or password",
      headers={"WWW-Authenticate": "Bearer"},
    )

  version, old_hash = user.auth_version, user.hashed_password
  new_hash = old_hash
  if security.pwd_context.needs_update(old_hash):
    new_hash = await run_in_threadpool(security.get_hashed_password, form_data.password)

  return await run_in_threadpool(
    _complete_login, session, user, version, old_hash, new_hash, _request_details(request)
  )


@router.post("/login/test-token", response_model=UserOut)
def read_me(current_user: CurrentUser) -> User:
  return current_user


@router.post("/logout")
@limiter.limit("20/minute")
def logout(request: Request, response: Response, session: SessionDep, user: CurrentUser) -> dict[str, str]:
  # Revoke every issued access token, including copies on other devices.
  session.execute(update(User).where(User.id == user.id).values(auth_version=User.auth_version + 1))
  session.commit()
  return {"message": "Signed out of all devices"}


@router.post("/sign-up", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def sign_up(request: Request, response: Response, session: SessionDep, user: UserIn) -> User:
  email = str(user.email).lower()
  if get_user(session, email) is not None:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists"
    )

  account = User(
    firstname=user.firstname,
    lastname=user.lastname,
    username=generate_username(),
    email=email,
    hashed_password=security.get_hashed_password(user.password),
    password_is_set=True,
  )
  session.add(account)

  _queue_optional_email(
    session,
    to_email=email,
    subject="Welcome to Sunsowt",
    template_name="account_creation.html",
    context={
      "first_name": account.firstname,
      "last_name": account.lastname,
      "login_url": f"{settings.FRONTEND_HOST.rstrip('/')}/auth/login",
    },
  )

  try:
    session.commit()
  except IntegrityError:
    session.rollback()
    raise HTTPException(
      status_code=409, detail="An account with this email already exists"
    ) from None

  session.refresh(account)
  return account


@router.post("/reset-password")
@limiter.limit("5/5 minutes")
def reset_user_password(request: Request, response: Response, session: SessionDep, payload: PasswordResetIn) -> dict[str, str]:
  # Check availability before lookup so a missing email provider cannot disclose accounts.
  ensure_notifications_configured()
  user = get_user(session, str(payload.email))
  if user is None or user.is_disabled:
    return {"detail": _RESET_MESSAGE}

  token = secrets.token_urlsafe(48)
  user.password_setup_token = hashlib.sha256(token.encode()).hexdigest()
  user.password_setup_token_expires_at = datetime.now(UTC) + timedelta(
    hours=settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS
  )
  reset_url = (
    f"{settings.FRONTEND_HOST.rstrip('/')}/auth/password-reset?" f"{urlencode({'token': token})}"
  )
  request_details = _request_details(request)

  queue_email(
    session=session,
    to_email=user.email,
    subject="Reset your Sunsowt password",
    template_name="password_reset.html",
    context={
      **request_details,
      "request_date": request_details["date"],
      "firstname": user.firstname,
      "reset_url": reset_url,
    },
  )
  session.add(user)
  session.commit()
  return {"detail": _RESET_MESSAGE}


@router.post("/setup-password")
@limiter.limit("10/5 minutes")
def set_user_password(request: Request, response: Response, session: SessionDep, payload: SetPasswordIn) -> dict[str, str]:
  hashed_token = hashlib.sha256(payload.token.encode()).hexdigest()
  user = session.exec(select(User).where(User.password_setup_token == hashed_token)).first()
  now = datetime.now(UTC)

  if (
    user is None
    or user.is_disabled
    or user.password_setup_token_expires_at is None
    or as_utc(user.password_setup_token_expires_at) <= now
  ):
    raise HTTPException(status_code=400, detail="Invalid or expired password reset link")

  # Matching the token and version in the UPDATE makes simultaneous reuse fail.
  result = session.execute(
    update(User)
    .where(
      User.id == user.id,
      User.password_setup_token == hashed_token,
      User.auth_version == user.auth_version,
      User.password_setup_token_expires_at > now,
      User.is_disabled == False,  # noqa: E712
    )
    .values(
      hashed_password=security.get_hashed_password(payload.password),
      password_setup_token=None,
      password_setup_token_expires_at=None,
      password_is_set=True,
      auth_version=User.auth_version + 1,
    )
    .execution_options(synchronize_session=False),
  )

  if result.rowcount != 1:
    session.rollback()
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired password reset link"
    )

  details = _request_details(request)
  _queue_optional_email(
    session,
    to_email=user.email,
    subject="Your Sunsowt password was changed",
    template_name="password_reset_successful.html",
    context={
      **details,
      "firstname": user.firstname,
      "reset_time": details["date"],
      "setup_time": details["date"],
      "login_url": f"{settings.FRONTEND_HOST.rstrip('/')}/auth/login",
      "current_year": now.year,
    },
  )

  session.commit()
  return {"message": "Password updated. Sign in with your new password."}
