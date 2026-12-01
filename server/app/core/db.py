"""PostgreSQL connections and credential-safe startup diagnostics."""

from pydantic import SecretStr
from sqlalchemy.engine import URL
from sqlalchemy.exc import OperationalError
from sqlmodel import create_engine

from app.core.config import normalize_database_url, settings


def database_connection_hint(error: OperationalError) -> str:
  """Explain connection failures without logging a driver message or credentials."""
  reason = str(error.orig).lower()
  if "network is unreachable" in reason or "no route to host" in reason:
    return (
      "PostgreSQL network is unreachable. Supabase direct endpoints normally require IPv6. "
      "For an IPv4-only network, copy the Session pooler URL (port 5432) from Supabase's "
      "Connect dialog into SUPABASE_CONNECTION_STRING. The existing "
      "SUPABASE_DIRECT_CONNECTION_STRING setting is also supported. "
      "Increasing the timeout will not fix an unavailable network route."
    )
  if "password authentication failed" in reason or "tenant or user not found" in reason:
    return (
      "PostgreSQL authentication failed. Check the database password and copy the exact "
      "username from Supabase Connect; shared poolers use a project-qualified username."
    )
  if any(
    message in reason
    for message in (
      "could not translate host name",
      "name or service not known",
      "temporary failure in name resolution",
    )
  ):
    return "PostgreSQL hostname could not be resolved. Check the connection hostname and DNS."
  if "timeout" in reason or "timed out" in reason:
    return (
      "PostgreSQL connection timed out. Check that the Supabase project is running and "
      "the configured host and port are reachable from this network. "
      "Use the Session pooler on IPv4-only networks."
    )
  return (
    "Unable to connect to PostgreSQL. Check the Supabase connection URL, project status, "
    "network access, credentials, and TLS settings."
  )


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
