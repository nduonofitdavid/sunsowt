"""Add session revocation, payment snapshots, and unique ticket positions."""

import sqlalchemy as sa
from alembic import op

revision = "0002_secure_ticketing"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None


def _add_missing(table, column):
  names = {item["name"] for item in sa.inspect(op.get_bind()).get_columns(table)}
  if column.name not in names:
    op.add_column(table, column)
    return True
  return False


def upgrade():
  _add_missing("user", sa.Column("auth_version", sa.Integer(), nullable=False, server_default="0"))
  _add_missing("transaction", sa.Column("reservation_expires_at", sa.DateTime(), nullable=True))
  _add_missing("transaction", sa.Column("verification_token_hash", sa.String(), nullable=True))
  _add_missing("transaction", sa.Column("attendee_data", sa.JSON(), nullable=True))
  _add_missing("transaction", sa.Column("review_reason", sa.String(), nullable=True))
  added = _add_missing(
    "ticket", sa.Column("sequence_number", sa.Integer(), nullable=False, server_default="1")
  )
  if added:
    # Preserve every legacy ticket; old multi-ticket orders need distinct slots.
    connection = op.get_bind()
    rows = connection.execute(
      sa.text("SELECT id, transaction_id FROM ticket ORDER BY transaction_id, date_created, id")
    ).mappings()
    current_transaction, sequence = None, 0
    for row in rows:
      if row["transaction_id"] != current_transaction:
        current_transaction, sequence = row["transaction_id"], 0
      sequence += 1
      connection.execute(
        sa.text("UPDATE ticket SET sequence_number = :sequence WHERE id = :id"),
        {"sequence": sequence, "id": row["id"]},
      )
  op.execute(sa.text("UPDATE ticket SET alread_used = FALSE WHERE alread_used IS NULL"))
  op.execute(sa.text("UPDATE ticket SET revoked = FALSE WHERE revoked IS NULL"))
  schema = sa.inspect(op.get_bind())
  constraints = schema.get_unique_constraints("ticket") + schema.get_indexes("ticket")
  if not any(
    item.get("column_names") == ["transaction_id", "sequence_number"] and item.get("unique", True)
    for item in constraints
  ):
    op.create_index(
      "unique_transaction_ticket", "ticket", ["transaction_id", "sequence_number"], unique=True
    )


def downgrade():
  # Removing snapshots or uniqueness can invalidate payments and admission codes.
  raise RuntimeError("Restore a pre-upgrade backup to roll back this data-preserving migration")
