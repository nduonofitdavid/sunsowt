"""Add leases, terminal failures, and provider acceptance receipts to mail outbox."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0005_mailgun_outbox"
down_revision = "d586c5409d0c"
branch_labels = None
depends_on = None


def upgrade():
  op.add_column(
    "notificationoutbox", sa.Column("claimed_at", sa.DateTime(timezone=True), nullable=True)
  )
  op.add_column("notificationoutbox", sa.Column("claim_token", postgresql.UUID(), nullable=True))
  op.add_column(
    "notificationoutbox", sa.Column("failed_at", sa.DateTime(timezone=True), nullable=True)
  )
  op.add_column(
    "notificationoutbox", sa.Column("provider_message_id", sa.String(256), nullable=True)
  )
  op.create_index("ix_notificationoutbox_claimed_at", "notificationoutbox", ["claimed_at"])


def downgrade():
  raise RuntimeError("Restore a verified backup to roll back mail delivery history and claims")
