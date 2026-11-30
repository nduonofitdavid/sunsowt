"""Runtime configuration; Supabase credentials stay server-side and redacted."""

import os
import secrets
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field, SecretStr, model_validator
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
  SECRET_KEY: str = ""
  ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, ge=5, le=1440)
  FRONTEND_HOST: str = Field(
    default="http://localhost:5173",
    validation_alias=AliasChoices("FRONTEND_HOST", "FRONTEND_URL"),
  )
  CORS_ORIGINS: list[str] = []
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
    if not self.FRONTEND_HOST.startswith(("http://", "https://")):
      raise ValueError("FRONTEND_HOST must be an http(s) URL")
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


settings = Settings()
