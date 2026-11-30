"""Postgre database connection"""

from pydantic import SecretStr
from sqlalchemy.engine import URL
from sqlmodel import create_engine

from app.core.config import normalize_database_url, settings


def build_engine(connection_string: str | SecretStr | URL, **engine_options):
  url = normalize_database_url(connection_string, environment=settings.ENVIRONMENT)
  overrides = dict(engine_options.pop("connect_args", {}))
  option_parts = [url.query.get("options", ""), "-c timezone=UTC", overrides.pop("options", "")]
  url = url.difference_update_query(["options"])
  options = {
    "echo": False,
    "hide_parameters": True,
    "pool_pre_ping": True,
    "pool_recycle": 300,
    "pool_size": settings.DATABASE_POOL_SIZE,
    "max_overflow": settings.DATABASE_MAX_OVERFLOW,
    "pool_timeout": 15,
    **engine_options,
  }
  return create_engine(
    url,
    connect_args={
      "connect_timeout": settings.DATABASE_CONNECT_TIMEOUT_SECONDS,
      **overrides,
      "options": " ".join(part for part in option_parts if part),
    },
    **options,
  )


engine = build_engine(settings.database_url)
