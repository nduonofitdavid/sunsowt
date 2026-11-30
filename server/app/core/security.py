"""Password hashing and short-lived, versioned access tokens."""

from datetime import UTC, datetime, timedelta

import jwt
from passlib.context import CryptContext

from app.core.config import settings

ALGORITHM = "HS256"
pwd_context = CryptContext(
  schemes=["pbkdf2_sha256", "bcrypt"], deprecated="auto", pbkdf2_sha256__default_rounds=600_000
)


def verify_password(plain_password: str, hashed_password: str) -> bool:
  """Keep legacy bcrypt accounts usable while rejecting malformed hashes."""
  try:
    return pwd_context.verify(plain_password, hashed_password)
  except (TypeError, ValueError):
    return False


def get_hashed_password(password: str) -> str:
  # PBKDF2 supports long Unicode passwords without bcrypt's 72-byte truncation.
  return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
  now = datetime.now(UTC)
  expiry = (
    expires_delta
    if expires_delta is not None
    else timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
  )
  payload = data.copy()
  payload.update({"iat": now, "exp": now + expiry, "typ": "access"})
  return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)
