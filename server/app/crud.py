"""Account queries shared by authentication and profile updates."""

from sqlalchemy import func
from sqlmodel import Session, select
from starlette.concurrency import run_in_threadpool

from app.core.security import get_hashed_password, verify_password
from app.model import User

# Run an equivalent password check when an email does not exist.
_DUMMY_PASSWORD_HASH = get_hashed_password("unused-account-password")


def get_user(session: Session, email: str) -> User | None:
  return session.exec(
    select(User).where(func.lower(User.email) == str(email).strip().lower()),
  ).first()


async def authenticate(session: Session, email: str, password: str) -> User | None:
  user = await run_in_threadpool(get_user, session, email)
  password_hash = user.hashed_password if user else _DUMMY_PASSWORD_HASH
  password_matches = await run_in_threadpool(verify_password, password, password_hash)
  if user is None or not password_matches or user.is_disabled or not user.password_is_set:
    return None
  return user
