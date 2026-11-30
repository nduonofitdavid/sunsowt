"""Baseline schema; preserve tables created by the legacy application.

The immutable table definitions also initialize fresh installations. The following
revision upgrades existing legacy tables without deleting business records.
"""

import sqlalchemy as sa
from alembic import op

revision = "0001_baseline"
down_revision = None
branch_labels = None
depends_on = None


def _create_table(name, *columns, **kwargs):
  if name not in sa.inspect(op.get_bind()).get_table_names():
    op.create_table(name, *columns, **kwargs)


def _create_index(name, table, columns, **kwargs):
  op.create_index(name, table, columns, if_not_exists=True, **kwargs)


def upgrade():
  _create_table(
    "eventtype",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("name", sa.String(length=20), nullable=False),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(op.f("ix_eventtype_name"), "eventtype", ["name"], unique=True)
  _create_table(
    "notificationoutbox",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("to_email", sa.String(), nullable=False),
    sa.Column("subject", sa.String(), nullable=False),
    sa.Column("template_name", sa.String(), nullable=False),
    sa.Column("context", sa.JSON(), nullable=False),
    sa.Column("ticket_id", sa.String(), nullable=True),
    sa.Column("created_at", sa.DateTime(), nullable=False),
    sa.Column("available_at", sa.DateTime(), nullable=False),
    sa.Column("sent_at", sa.DateTime(), nullable=True),
    sa.Column("attempts", sa.Integer(), nullable=False),
    sa.Column("last_error", sa.String(), nullable=True),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(
    op.f("ix_notificationoutbox_available_at"), "notificationoutbox", ["available_at"], unique=False
  )
  _create_table(
    "tickettype",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("name", sa.String(length=256), nullable=False),
    sa.Column("title", sa.String(length=256), nullable=False),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(op.f("ix_tickettype_name"), "tickettype", ["name"], unique=True)
  _create_index(op.f("ix_tickettype_title"), "tickettype", ["title"], unique=True)
  _create_table(
    "user",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("firstname", sa.String(), nullable=False),
    sa.Column("lastname", sa.String(), nullable=False),
    sa.Column("username", sa.String(), nullable=False),
    sa.Column("email", sa.String(length=256), nullable=False),
    sa.Column("image_path", sa.String(), nullable=True),
    sa.Column("hashed_password", sa.String(), nullable=False),
    sa.Column("password_setup_token", sa.String(), nullable=True),
    sa.Column("password_setup_token_expires_at", sa.DateTime(), nullable=True),
    sa.Column("password_is_set", sa.Boolean(), nullable=False),
    sa.Column("is_admin", sa.Boolean(), nullable=False),
    sa.Column("is_disabled", sa.Boolean(), nullable=False),
    sa.Column("auth_version", sa.Integer(), server_default="0", nullable=False),
    sa.Column("date_created", sa.DateTime(), nullable=False),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(op.f("ix_user_email"), "user", ["email"], unique=True)
  _create_index(op.f("ix_user_username"), "user", ["username"], unique=True)
  _create_table(
    "event",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("event_type", sa.Uuid(), nullable=False),
    sa.Column("image_path", sa.String(length=500), nullable=False),
    sa.Column("title", sa.String(length=256), nullable=False),
    sa.Column("description", sa.String(length=2000), nullable=False),
    sa.Column("location", sa.String(length=256), nullable=False),
    sa.Column("start_date", sa.DateTime(), nullable=False),
    sa.Column("end_date", sa.DateTime(), nullable=False),
    sa.Column("ticket_count", sa.Integer(), nullable=False),
    sa.Column("created_at", sa.DateTime(), nullable=False),
    sa.Column("is_featured_event", sa.Boolean(), nullable=False),
    sa.Column("is_active", sa.Boolean(), nullable=False),
    sa.ForeignKeyConstraint(
      ["event_type"],
      ["eventtype.id"],
    ),
    sa.PrimaryKeyConstraint("id"),
    sa.UniqueConstraint("title", "location", "start_date", name="unique_event_constraint"),
  )
  _create_index(op.f("ix_event_title"), "event", ["title"], unique=False)
  _create_table(
    "ticketprice",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("event_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_type_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_type_name", sa.String(), nullable=False),
    sa.Column("price", sa.Integer(), nullable=False),
    sa.Column("date_created", sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(
      ["event_id"],
      ["event.id"],
    ),
    sa.ForeignKeyConstraint(
      ["ticket_type_id"],
      ["tickettype.id"],
    ),
    sa.PrimaryKeyConstraint("id"),
    sa.UniqueConstraint("event_id", "ticket_type_id", name="unique_ticket_price_constraint"),
  )
  _create_index(op.f("ix_ticketprice_event_id"), "ticketprice", ["event_id"], unique=False)
  _create_index(
    op.f("ix_ticketprice_ticket_type_id"), "ticketprice", ["ticket_type_id"], unique=False
  )
  _create_table(
    "transaction",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("user_id", sa.Uuid(), nullable=True),
    sa.Column("event_id", sa.Uuid(), nullable=False),
    sa.Column("buyer_firstname", sa.String(), nullable=False),
    sa.Column("buyer_lastname", sa.String(), nullable=False),
    sa.Column("buyer_email", sa.String(), nullable=False),
    sa.Column("ticket_type_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_type", sa.String(), nullable=False),
    sa.Column("unit_price", sa.Integer(), nullable=False),
    sa.Column("total_price", sa.Integer(), nullable=False),
    sa.Column("ticket_count", sa.Integer(), nullable=False),
    sa.Column("transaction_reference", sa.String(length=500), nullable=False),
    sa.Column("transaction_status", sa.Integer(), nullable=False),
    sa.Column("created_at", sa.DateTime(), nullable=False),
    sa.Column("completed_at", sa.DateTime(), nullable=True),
    sa.Column("reservation_expires_at", sa.DateTime(), nullable=True),
    sa.Column("verification_token_hash", sa.String(), nullable=True),
    sa.Column("review_reason", sa.String(), nullable=True),
    sa.Column("attendee_data", sa.JSON(), nullable=True),
    sa.ForeignKeyConstraint(
      ["event_id"],
      ["event.id"],
    ),
    sa.ForeignKeyConstraint(
      ["ticket_type_id"],
      ["tickettype.id"],
    ),
    sa.ForeignKeyConstraint(
      ["user_id"],
      ["user.id"],
    ),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(op.f("ix_transaction_event_id"), "transaction", ["event_id"], unique=False)
  _create_index(
    op.f("ix_transaction_ticket_type_id"), "transaction", ["ticket_type_id"], unique=False
  )
  _create_index(
    op.f("ix_transaction_transaction_reference"),
    "transaction",
    ["transaction_reference"],
    unique=True,
  )
  _create_index(op.f("ix_transaction_user_id"), "transaction", ["user_id"], unique=False)
  _create_table(
    "ticket",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("event_id", sa.Uuid(), nullable=False),
    sa.Column("transaction_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_type_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_type", sa.String(length=400), nullable=False),
    sa.Column("user_id", sa.Uuid(), nullable=True),
    sa.Column("attendee_firstname", sa.String(), nullable=True),
    sa.Column("attendee_lastname", sa.String(), nullable=True),
    sa.Column("attendee_email", sa.String(), nullable=True),
    sa.Column("date_created", sa.DateTime(), nullable=False),
    sa.Column("alread_used", sa.Boolean(), nullable=False),
    sa.Column("revoked", sa.Boolean(), nullable=False),
    sa.Column("checked_in_at", sa.DateTime(), nullable=True),
    sa.Column("sequence_number", sa.Integer(), server_default="1", nullable=False),
    sa.ForeignKeyConstraint(
      ["event_id"],
      ["event.id"],
    ),
    sa.ForeignKeyConstraint(
      ["ticket_type_id"],
      ["tickettype.id"],
    ),
    sa.ForeignKeyConstraint(
      ["transaction_id"],
      ["transaction.id"],
    ),
    sa.ForeignKeyConstraint(
      ["user_id"],
      ["user.id"],
    ),
    sa.PrimaryKeyConstraint("id"),
    sa.UniqueConstraint("transaction_id", "sequence_number", name="unique_transaction_ticket"),
  )
  _create_index(op.f("ix_ticket_event_id"), "ticket", ["event_id"], unique=False)
  _create_index(op.f("ix_ticket_ticket_type_id"), "ticket", ["ticket_type_id"], unique=False)
  _create_index(op.f("ix_ticket_transaction_id"), "ticket", ["transaction_id"], unique=False)
  _create_index(op.f("ix_ticket_user_id"), "ticket", ["user_id"], unique=False)
  _create_table(
    "tickethistory",
    sa.Column("id", sa.Uuid(), nullable=False),
    sa.Column("ticket_id", sa.Uuid(), nullable=False),
    sa.Column("ticket_state", sa.Integer(), nullable=False),
    sa.Column("performed_by", sa.Uuid(), nullable=True),
    sa.Column("performed_at", sa.DateTime(), nullable=False),
    sa.Column("reason", sa.String(length=256), nullable=True),
    sa.ForeignKeyConstraint(
      ["performed_by"],
      ["user.id"],
    ),
    sa.ForeignKeyConstraint(
      ["ticket_id"],
      ["ticket.id"],
    ),
    sa.PrimaryKeyConstraint("id"),
  )
  _create_index(
    op.f("ix_tickethistory_performed_by"), "tickethistory", ["performed_by"], unique=False
  )
  _create_index(op.f("ix_tickethistory_ticket_id"), "tickethistory", ["ticket_id"], unique=False)


def downgrade():
  raise RuntimeError(
    "Baseline downgrade is intentionally disabled; restore a database backup instead"
  )
