"""Retain ordered event gallery images alongside each event cover."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0006_event_gallery"
down_revision = "0005_mailgun_outbox"
branch_labels = None
depends_on = None


def upgrade():
  op.add_column(
    "event",
    sa.Column(
      "gallery_images", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")
    ),
  )


def downgrade():
  raise RuntimeError("Restore a verified backup to roll back stored event photos")
