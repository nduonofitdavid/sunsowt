"""Use PostgreSQL timestamps and preserve event ownership and audit records."""

import sqlalchemy as sa
from alembic import op

revision = "0003_postgresql_event_records"
down_revision = "0002_secure_ticketing"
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
)


def upgrade():
  connection = op.get_bind()
  if connection.dialect.name != "postgresql":
    raise RuntimeError("This migration requires PostgreSQL")
  schema = sa.inspect(connection)
  columns = {column["name"]: column for column in schema.get_columns("event")}
  if "created_by" not in columns:
    # The creator of a historical event cannot be inferred safely. New event
    # creation always sets the authenticated administrator explicitly.
    op.add_column("event", sa.Column("created_by", sa.Uuid(), nullable=True))
    op.create_foreign_key("fk_event_created_by_user", "event", "user", ["created_by"], ["id"])
  elif not columns["created_by"]["nullable"]:
    op.alter_column("event", "created_by", nullable=True)
  if "ix_event_created_by" not in {index["name"] for index in schema.get_indexes("event")}:
    op.create_index("ix_event_created_by", "event", ["created_by"])
  if "is_full" not in columns:
    op.add_column(
      "event", sa.Column("is_full", sa.Boolean(), nullable=False, server_default=sa.false())
    )
  if "eventrecord" not in schema.get_table_names():
    op.create_table(
      "eventrecord",
      sa.Column("id", sa.Uuid(), primary_key=True),
      sa.Column("performed_at", sa.DateTime(timezone=True), nullable=False),
      sa.Column("performed_by", sa.Uuid(), sa.ForeignKey("user.id"), nullable=False),
      sa.Column("action_type", sa.Integer(), nullable=False),
      sa.Column("event_id", sa.Uuid(), sa.ForeignKey("event.id"), nullable=False),
      sa.Column("description", sa.String(length=256), nullable=False),
    )
    op.create_index("ix_eventrecord_performed_by", "eventrecord", ["performed_by"])
  else:
    action_type = next(
      column["type"]
      for column in schema.get_columns("eventrecord")
      if column["name"] == "action_type"
    )
    if not isinstance(action_type, sa.Integer):
      op.alter_column(
        "eventrecord",
        "action_type",
        type_=sa.Integer(),
        postgresql_using="CASE action_type::text WHEN 'CREATED' THEN 0 WHEN 'EDITED' THEN 1 WHEN 'DISABLED' THEN 2 ELSE action_type::text::integer END",
      )
  # The old application's naive values represented UTC. Convert explicitly,
  # independent of the migration connection's or server's configured timezone.
  schema = sa.inspect(connection)
  quote = connection.dialect.identifier_preparer.quote
  for table in TABLES:
    for column in schema.get_columns(table):
      if isinstance(column["type"], sa.DateTime) and not column["type"].timezone:
        op.alter_column(
          table,
          column["name"],
          type_=sa.DateTime(timezone=True),
          existing_nullable=column["nullable"],
          postgresql_using=f"{quote(column['name'])} AT TIME ZONE 'UTC'",
        )


def downgrade():
  raise RuntimeError("Restore a verified backup to roll back event audit history")
