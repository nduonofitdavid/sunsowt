"""Runtime configuration; Supabase credentials stay server-side and redacted."""

import os
import re
import secrets
from pathlib import Path
from typing import Literal, Self
from urllib.parse import urlsplit

from pydantic import AliasChoices, EmailStr, Field, SecretStr, computed_field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url
from sqlalchemy.exc import ArgumentError


def normalize_database_url(
  connection_string: str | SecretStr | URL, *, environment: str | None = None
) -> URL:
  value = (
    connection_string.get_secret_value()
    if isinstance(connection_string, SecretStr)
    else connection_string
  )
  try:
    url = make_url(value)
    if url.drivername not in {"postgres", "postgresql", "postgresql+psycopg2"}:
      raise ValueError
    if not url.host or not url.database or not url.username:
      raise ValueError
    # Accessing port also validates malformed values without connecting.
    _port = url.port
  except (ArgumentError, TypeError, ValueError):
    raise ValueError("A valid Supabase PostgreSQL connection URL is required") from None

  url = url.set(drivername="postgresql+psycopg2")
  if "sslmode" not in url.query:
    url = url.update_query_dict({"sslmode": "require"})

  sslmode = url.query["sslmode"]
  if sslmode not in {"disable", "allow", "prefer", "require", "verify-ca", "verify-full"}:
    raise ValueError("The PostgreSQL SSL mode is invalid")
  if environment == "production" and sslmode not in {"require", "verify-ca", "verify-full"}:
    raise ValueError("Production database connections must require TLS")
  return url


BASE_DIR = Path(__file__).resolve().parents[1]
ENV_FILE = os.environ.get("HHIKER_ENV_FILE", str(BASE_DIR / ".env")) or None


class Settings(BaseSettings):
  model_config = SettingsConfigDict(
    env_file=ENV_FILE, extra="ignore", populate_by_name=True, hide_input_in_errors=True
  )

  ENVIRONMENT: Literal["development", "test", "production"] = "development"
  PROJECT_NAME: str = "Sunsowt API"
  API_V1_STR: str = "/api/v1"
  SECRET_KEY: str = Field(default="", repr=False)
  ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, ge=5, le=1440)
  FRONTEND_HOST: str = Field(
    default="http://localhost:5173",
    validation_alias=AliasChoices("FRONTEND_HOST", "FRONTEND_URL"),
  )
  CORS_ORIGINS: list[str] = Field(default_factory=list)
  SUPABASE_DIRECT_CONNECTION_STRING: SecretStr = Field(
    repr=False,
    validation_alias=AliasChoices(
      "SUPABASE_CONNECTION_STRING", "SUPABASE_DIRECT_CONNECTION_STRING"
    ),
  )

  DATABASE_POOL_SIZE: int = Field(default=5, ge=1, le=20)
  DATABASE_MAX_OVERFLOW: int = Field(default=5, ge=0, le=20)
  DATABASE_CONNECT_TIMEOUT_SECONDS: int = Field(default=10, ge=1, le=60)
  RATE_LIMIT_STORAGE_URI: str = "memory://"
  RATE_LIMIT_REQUESTS: int = Field(default=120, ge=1)
  RATE_LIMIT_ENABLED: bool = True

  PAYSTACK_SECRET_KEY: str | None = Field(
    default=None,
    validation_alias=AliasChoices("PAYSTACK_SECRET_KEY", "PAYSTACK_TEST_SECRET"),
  )
  PAYSTACK_BASE_URL: str = "https://api.paystack.co"
  PAYMENT_RESERVATION_MINUTES: int = Field(default=30, ge=5, le=120)
  CLOUDINARY_CLOUD_NAME: str | None = None
  CLOUDINARY_API_KEY: str | None = None
  CLOUDINARY_API_SECRET: str | None = None
  ADMIN_USER: str | None = None

  EMAILS_FROM_EMAIL: EmailStr | None = None
  EMAILS_FROM_NAME: str | None = Field(default=None, max_length=100)

  MAILGUN_API_KEY: SecretStr | None = Field(default=None, repr=False)
  MAILGUN_SANDBOX_DOMAIN: str | None = Field(
    default=None, validation_alias=AliasChoices("MAILGUN_DOMAIN", "MAILGUN_SANDBOX_DOMAIN")
  )
  MAILGUN_BASE_URL: str = "https://api.mailgun.net"
  MAILGUN_BACKGROUND_DISPATCH: bool = True
  MAILGUN_POLL_SECONDS: int = Field(default=30, ge=10, le=3600)

  @model_validator(mode="after")
  def _set_default_emails_from(self) -> Self:
    """Use the same sender and a trusted API endpoint for every notification."""
    if not self.EMAILS_FROM_NAME:
      self.EMAILS_FROM_NAME = "Sunsowt"
    if any(char in self.EMAILS_FROM_NAME for char in "\r\n"):
      raise ValueError("Email sender name must be a single line")
    domain = (self.MAILGUN_SANDBOX_DOMAIN or "").strip().lower()
    if domain:
      if len(domain) > 253 or not re.fullmatch(
        r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?",
        domain,
      ):
        raise ValueError("MAILGUN_SANDBOX_DOMAIN must be a domain name")
      self.MAILGUN_SANDBOX_DOMAIN = domain
      if not self.EMAILS_FROM_EMAIL:
        self.EMAILS_FROM_EMAIL = f"postmaster@{domain}"
    try:
      base = urlsplit(self.MAILGUN_BASE_URL)
      valid_path = base.path.rstrip("/") in {"", "/v3", f"/v3/{domain}", f"/v3/{domain}/messages"}
      if (
        base.scheme != "https"
        or base.hostname not in {"api.mailgun.net", "api.eu.mailgun.net"}
        or base.port not in {None, 443}
        or base.username
        or base.password
        or base.query
        or base.fragment
        or not valid_path
      ):
        raise ValueError
    except ValueError:
      raise ValueError("MAILGUN_BASE_URL must use the official HTTPS US or EU API endpoint") from None
    self.MAILGUN_BASE_URL = f"https://{base.hostname}"
    return self

  EMAIL_RESET_TOKEN_EXPIRE_HOURS: int = Field(default=1, ge=1, le=24)

  @computed_field
  @property
  def emails_enabled(self) -> bool:
    """Mailgun is optional; account and ticket storage remain usable without it."""
    return bool(
      self.MAILGUN_API_KEY
      and self.MAILGUN_API_KEY.get_secret_value().strip()
      and self.MAILGUN_SANDBOX_DOMAIN
      and self.EMAILS_FROM_EMAIL
    )

  @model_validator(mode="after")
  def validate_runtime(self):
    normalize_database_url(self.SUPABASE_DIRECT_CONNECTION_STRING, environment=self.ENVIRONMENT)
    if not self.SECRET_KEY:
      if self.ENVIRONMENT == "production":
        raise ValueError("Production requires a persistent SECRET_KEY")
      self.SECRET_KEY = secrets.token_urlsafe(48)
    if len(self.SECRET_KEY) < 32:
      raise ValueError("SECRET_KEY must contain at least 32 characters")
    self.FRONTEND_HOST = self.FRONTEND_HOST.rstrip("/")
    origins = [self.FRONTEND_HOST, *self.CORS_ORIGINS]
    for origin in origins:
      try:
        parsed = urlsplit(origin)
        _port = parsed.port
        if (
          parsed.scheme not in {"http", "https"}
          or not parsed.hostname
          or parsed.username
          or parsed.password
          or parsed.path not in {"", "/"}
          or parsed.query
          or parsed.fragment
        ):
          raise ValueError
      except ValueError:
        raise ValueError("Frontend and CORS settings must be complete http(s) origins") from None
      if self.ENVIRONMENT == "production" and parsed.scheme != "https":
        raise ValueError("Production frontend and CORS origins must use HTTPS")
    self.CORS_ORIGINS = [origin.rstrip("/") for origin in self.CORS_ORIGINS]
    if self.ENVIRONMENT == "production":
      if (
        not self.RATE_LIMIT_STORAGE_URI.startswith(("redis://", "rediss://"))
        or not self.RATE_LIMIT_ENABLED
      ):
        raise ValueError("Production requires shared Redis rate limiting")
      if not self.FRONTEND_HOST.startswith("https://"):
        raise ValueError("Production FRONTEND_HOST must use HTTPS")
    return self

  @property
  def database_url(self) -> URL:
    return normalize_database_url(
      self.SUPABASE_DIRECT_CONNECTION_STRING, environment=self.ENVIRONMENT
    )


settings = Settings()  # type: ignore
