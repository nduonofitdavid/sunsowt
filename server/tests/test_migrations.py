"""Exercise PostgreSQL migrations in isolated schemas with synthetic records."""

import uuid
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, text

BASE = Path(__file__).resolve().parents[1]


def upgrade(engine):
  config = Config(str(BASE / "alembic.ini"))
  config.set_main_option("script_location", str(BASE / "migrations"))
  with engine.begin() as connection:
    config.attributes["connection"] = connection
    command.upgrade(config, "head")


def test_fresh_database_has_current_schema_and_unique_ticket_positions(empty_db_engine):
  upgrade(empty_db_engine)
  upgrade(empty_db_engine)
  schema = inspect(empty_db_engine)
  assert "notificationoutbox" in schema.get_table_names()
  assert "eventrecord" in schema.get_table_names()
  assert "auth_version" in {item["name"] for item in schema.get_columns("user")}
  assert "attendee_data" in {item["name"] for item in schema.get_columns("transaction")}
  assert "created_by" in {item["name"] for item in schema.get_columns("event")}
  gallery = next(item for item in schema.get_columns("event") if item["name"] == "gallery_images")
  assert gallery["type"].__class__.__name__ == "JSONB"
  assert gallery["nullable"] is False
  assert "[]" in gallery["default"]
  constraints = schema.get_unique_constraints("ticket") + schema.get_indexes("ticket")
  recipient = next(item for item in schema.get_columns("ticket") if item["name"] == "recipient_user_id")
  revision = next(item for item in schema.get_columns("ticket") if item["name"] == "delivery_version")
  assert recipient["nullable"] is True
  assert revision["nullable"] is False and "0" in revision["default"]
  assert any(
    item.get("column_names") == ["transaction_id", "sequence_number"] for item in constraints
  )
  for table, column in (("event", "start_date"), ("user", "date_created")):
    timestamp_type = next(
      item["type"] for item in schema.get_columns(table) if item["name"] == column
    )
    assert timestamp_type.timezone is True
  with empty_db_engine.connect() as connection:
    tables = connection.execute(
      text(
        "SELECT c.relname, c.relrowsecurity FROM pg_class c "
        "JOIN pg_namespace n ON n.oid = c.relnamespace "
        "WHERE n.nspname = current_schema() AND c.relkind = 'r' "
        "AND c.relname != 'alembic_version'"
      )
    ).all()
    assert tables
    assert all(rls_enabled for _name, rls_enabled in tables)


def test_existing_legacy_users_and_ticket_ids_are_preserved(empty_db_engine):
  user_id = uuid.uuid4()
  transaction_id = uuid.uuid4()
  ticket_ids = sorted(uuid.uuid4() for _ in range(3))
  with empty_db_engine.begin() as connection:
    connection.execute(
      text(
        'CREATE TABLE "user" ('
        "id UUID PRIMARY KEY, firstname VARCHAR, lastname VARCHAR, username VARCHAR, "
        "email VARCHAR, image_path VARCHAR, hashed_password VARCHAR, password_setup_token VARCHAR, "
        "password_setup_token_expires_at TIMESTAMP, password_is_set BOOLEAN, is_admin BOOLEAN, "
        "is_disabled BOOLEAN, date_created TIMESTAMP)"
      )
    )
    connection.execute(
      text(
        'INSERT INTO "user" '
        "(id,firstname,lastname,username,email,hashed_password,password_is_set,is_admin,is_disabled,date_created) "
        "VALUES (:id,'Legacy','Guest','legacy','legacy@example.com','synthetic-hash',true,false,false,'2025-01-01')"
      ),
      {"id": user_id},
    )
    connection.execute(
      text(
        "CREATE TABLE ticket (id UUID PRIMARY KEY, event_id UUID, transaction_id UUID, "
        "ticket_type_id UUID, ticket_type VARCHAR, user_id UUID, attendee_firstname VARCHAR, "
        "attendee_lastname VARCHAR, attendee_email VARCHAR, date_created TIMESTAMP, "
        "alread_used BOOLEAN, revoked BOOLEAN, checked_in_at TIMESTAMP)"
      )
    )
    for ticket_id in ticket_ids:
      connection.execute(
        text(
          "INSERT INTO ticket (id,transaction_id,date_created,alread_used,revoked) "
          "VALUES (:id,:transaction_id,'2025-01-01',false,false)"
        ),
        {"id": ticket_id, "transaction_id": transaction_id},
      )
  upgrade(empty_db_engine)
  upgrade(empty_db_engine)
  with empty_db_engine.connect() as connection:
    assert connection.execute(text('SELECT email,auth_version FROM "user"')).one() == (
      "legacy@example.com",
      0,
    )
    assert connection.execute(text("SELECT id,sequence_number FROM ticket ORDER BY id")).all() == [
      (ticket_id, position) for position, ticket_id in enumerate(ticket_ids, 1)
    ]
