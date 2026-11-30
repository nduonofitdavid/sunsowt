"""Keep application tables private from Supabase's anonymous and user Data API."""

import sqlalchemy as sa
from alembic import op

revision = "0004_supabase_api_isolation"
down_revision = "0003_postgresql_event_records"
branch_labels = None
depends_on = None

TABLES = (
  "user",
  "eventtype",
  "tickettype",
  "event",
  "eventrecord",
  "ticketprice",
  "transaction",
  "ticket",
  "tickethistory",
  "notificationoutbox",
  "alembic_version",
)


def upgrade():
  connection = op.get_bind()
  schema = connection.execute(sa.text("SELECT current_schema()")).scalar_one()
  quote = connection.dialect.identifier_preparer.quote
  roles = set(
    connection.execute(
      sa.text("SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')")
    ).scalars()
  )
  # This application authorizes requests in FastAPI using its own user accounts.
  # The direct database owner can operate normally; Supabase client roles cannot
  # bypass the API and read passwords, receipt secrets, or ticket credentials.
  for table in TABLES:
    qualified = f"{quote(schema)}.{quote(table)}"
    op.execute(sa.text(f"ALTER TABLE {qualified} ENABLE ROW LEVEL SECURITY"))
    op.execute(sa.text(f"REVOKE ALL PRIVILEGES ON TABLE {qualified} FROM PUBLIC"))
    for role in roles:
      op.execute(sa.text(f"REVOKE ALL PRIVILEGES ON TABLE {qualified} FROM {quote(role)}"))


def downgrade():
  raise RuntimeError(
    "Data API isolation is retained; review explicit access policies before changing it"
  )
