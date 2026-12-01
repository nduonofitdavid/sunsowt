"""Shared database and authentication dependencies."""

import asyncio
import logging
import math
import uuid
from collections.abc import Generator
from typing import Annotated

import jwt
from fastapi import BackgroundTasks, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from sqlmodel import Session

from app.core import security
from app.core.config import settings
from app.core.db import engine
from app.model import User
from app.services.notifications import deliver_pending

logger = logging.getLogger(__name__)

reusable_oauth2 = OAuth2PasswordBearer(
  tokenUrl=f"{settings.API_V1_STR}/auth/login/access-token",
)
oauth2_scheme_optional = OAuth2PasswordBearer(
  tokenUrl=f"{settings.API_V1_STR}/auth/login/access-token",
  auto_error=False,
)


async def _deliver_after_commit(database_engine) -> None:
  """Background delivery uses a fresh session, after the response is committed."""
  try:
    await asyncio.to_thread(deliver_pending, database_engine, limit=20)
  except Exception as error:
    # Business data and pending notification intent are already durable.
    logger.warning("Notification dispatch unavailable (%s)", type(error).__name__)


def get_session(background_tasks: BackgroundTasks) -> Generator[Session, None, None]:
  with Session(engine) as session:
    yield session
    if session.info.pop("notifications_queued", False) and settings.emails_enabled:
      background_tasks.add_task(_deliver_after_commit, engine)


# Release the request's connection before Mailgun background work starts.
SessionDep = Annotated[Session, Depends(get_session, scope="function")]
TokenDep = Annotated[str, Depends(reusable_oauth2)]
OptionalTokenDep = Annotated[str | None, Depends(oauth2_scheme_optional)]


def _credentials_error() -> HTTPException:
  return HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
  )


def _user_from_token(session: Session, token: str) -> User:
  try:
    payload = jwt.decode(
      token,
      settings.SECRET_KEY,
      algorithms=[security.ALGORITHM],
      options={"require": ["sub", "exp", "iat", "ver", "typ"]},
    )
    if payload.get("typ") != "access" or type(payload.get("ver")) is not int:
      raise ValueError("Invalid access token claims")
    if (
      any(
        type(payload.get(claim)) not in (int, float) or not math.isfinite(payload[claim])
        for claim in ("iat", "exp")
      )
      or payload["exp"] <= payload["iat"]
    ):
      raise ValueError("Invalid access token times")
    user_id = uuid.UUID(payload["sub"])
  except (InvalidTokenError, TypeError, ValueError, OverflowError, KeyError, AttributeError):
    raise _credentials_error() from None

  user = session.get(User, user_id)
  if (
    user is None
    or user.is_disabled
    or not user.password_is_set
    or payload["ver"] != user.auth_version
  ):
    raise _credentials_error()
  return user


def get_current_user(session: SessionDep, token: TokenDep) -> User:
  return _user_from_token(session, token)


def get_current_user_or_none(
  request: Request, session: SessionDep, token: OptionalTokenDep
) -> User | None:
  if token is None:
    # A malformed/unsupported Authorization header is not an anonymous request.
    if request.headers.get("authorization") is not None:
      raise _credentials_error()
    return None
  return _user_from_token(session, token)


def get_admin_user(user: Annotated[User, Depends(get_current_user)]) -> User:
  if not user.is_admin:
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator permissions are required")
  return user

CurrentUser = Annotated[User, Depends(get_current_user)]
AdminDep = Annotated[User, Depends(get_admin_user)]
OptionalUserDep = Annotated[User | None, Depends(get_current_user_or_none)]
