"""Keep purchase ownership separate from verified ticket recipients."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0007_ticket_recipients"
down_revision = "0006_event_gallery"
branch_labels = None
depends_on = None


def upgrade():
  op.add_column(
    "ticket", sa.Column("recipient_user_id", postgresql.UUID(as_uuid=True), nullable=True)
  )
  op.add_column(
    "ticket", sa.Column("delivery_version", sa.Integer(), nullable=False, server_default="0")
  )
  op.create_foreign_key("fk_ticket_recipient_user", "ticket", "user", ["recipient_user_id"], ["id"])
  op.create_index("ix_ticket_recipient_user_id", "ticket", ["recipient_user_id"])


def downgrade():
  raise RuntimeError("Restore a verified backup to roll back verified ticket recipients")
