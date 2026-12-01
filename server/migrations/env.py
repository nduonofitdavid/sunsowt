"""PostgreSQL migrations share the application's validated Supabase URL."""

from alembic import context
from sqlalchemy import create_engine, pool
from sqlalchemy.exc import OperationalError

from app.core.config import normalize_database_url, settings
from app.core.db import database_connection_hint
from app.model import SQLModel

config = context.config
target_metadata = SQLModel.metadata


def migrate(connection):
  if connection.dialect.name != "postgresql":
    raise RuntimeError("Sunsowt migrations require PostgreSQL")
  context.configure(
    connection=connection,
    target_metadata=target_metadata,
    compare_type=True,
    compare_server_default=True,
  )
  with context.begin_transaction():
    context.run_migrations()


def run_migrations_online():
  # Tests can inject a connection to an isolated PostgreSQL schema. Never create
  # a second connection that accidentally migrates the shared public schema.
  connection = config.attributes.get("connection")
  if connection is not None:
    migrate(connection)
    return
  configured = config.get_main_option("sqlalchemy.url")
  url = normalize_database_url(
    configured or settings.database_url, environment=settings.ENVIRONMENT
  )
  connectable = create_engine(
    url,
    poolclass=pool.NullPool,
    hide_parameters=True,
    connect_args={
      "connect_timeout": settings.DATABASE_CONNECT_TIMEOUT_SECONDS,
      "options": "-c timezone=UTC",
    },
  )
  try:
    with connectable.connect() as connection:
      migrate(connection)
  except OperationalError as error:
    raise RuntimeError(database_connection_hint(error)) from None
  finally:
    connectable.dispose()


if context.is_offline_mode():
  raise RuntimeError("Schema inspection requires a PostgreSQL connection; omit --sql")
else:
  run_migrations_online()
