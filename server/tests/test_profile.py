"""Profile, account summary, and configured administrator regressions."""

import asyncio
import io
import json
import uuid
from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException, Request, Response, UploadFile
from sqlmodel import SQLModel, select

from app import main
from app.api.routes import users
from app.core.config import settings
from app.model import Event, Ticket, Transaction, TransactionStatusEnum, User, UserOut
from tests.test_auth_users import _paid_ticket


@pytest.fixture
def profile_account(monkeypatch):
  """Exercise profile validation without external storage or authentication I/O."""

  async def run_inline(function, *args, **kwargs):
    return function(*args, **kwargs)

  monkeypatch.setattr(users, "run_in_threadpool", run_inline)
  account = User(
    firstname="Test",
    lastname="Guest",
    username="test_guest",
    email="guest@example.com",
    hashed_password="fixture",
    password_is_set=True,
  )
  session = MagicMock()
  session.get.return_value = account
  return account, session


def _edit_profile(account, session, **changes):
  fields = {"firstname": "Test", "lastname": "Guest", **changes}
  return asyncio.run(
    users.edit_user_profile.__wrapped__(
      request=Request({"type": "http", "method": "PUT", "path": "/users/edit-profile"}),
      response=Response(),
      user=account,
      session=session,
      **fields,
    )
  )


@pytest.mark.parametrize("username", ["ab", "spaces inside", "<script>", ".."])
def test_profile_rejects_invalid_username_before_database_writes(profile_account, username):
  account, session = profile_account
  with pytest.raises(HTTPException) as response:
    _edit_profile(account, session, username=username)
  assert response.value.status_code == 422
  session.execute.assert_not_called()


def test_profile_cannot_remove_and_replace_photo_together(profile_account):
  account, session = profile_account
  with pytest.raises(HTTPException) as response:
    _edit_profile(
      account,
      session,
      remove_profile_image=True,
      profile_image=UploadFile(filename="photo.png", file=io.BytesIO(b"fixture")),
    )
  assert response.value.status_code == 422
  session.execute.assert_not_called()


def test_profile_changes_normalize_username_and_preserve_admin_role(profile_account):
  account, session = profile_account
  account.is_admin = True
  session.exec.return_value.first.return_value = None
  session.execute.return_value.rowcount = 1
  response = _edit_profile(account, session, firstname="Updated", username=" New.User ")
  assert UserOut.model_validate(response).is_admin is True
  changes = session.execute.call_args.args[0].compile().params
  assert changes["username"] == "new.user"
  assert "is_admin" not in changes
  session.commit.assert_called_once()


def test_configured_admin_promotes_existing_account_without_resetting_it(monkeypatch):
  account = User(
    firstname="Existing",
    lastname="Member",
    username="existing_member",
    email="ADMIN@example.com",
    hashed_password="original-hash",
    is_disabled=True,
    password_is_set=True,
    auth_version=7,
  )
  monkeypatch.setattr(
    settings,
    "ADMIN_USER",
    json.dumps(
      {
        "firstname": "Configured",
        "lastname": "Admin",
        "email": "admin@example.com",
        "password": "ConfiguredStrongPassword123!",
      }
    ),
  )
  inspector = MagicMock()
  inspector.get_table_names.return_value = list(SQLModel.metadata.tables)
  inspector.get_columns.side_effect = lambda table: [
    {"name": column.name} for column in SQLModel.metadata.tables[table].columns
  ]
  monkeypatch.setattr(main, "inspect", lambda connection: inspector)
  session = MagicMock()
  session.exec.return_value.first.return_value = account
  context = MagicMock()
  context.__enter__.return_value = session
  monkeypatch.setattr(main, "Session", lambda engine: context)
  engine = MagicMock()
  engine.dialect.name = "postgresql"
  main.initialise_db(engine)
  main.initialise_db(engine)
  assert account.is_admin is True
  assert account.is_disabled is True
  assert account.hashed_password == "original-hash"
  assert account.firstname == "Existing"
  assert account.auth_version == 7
  session.add.assert_called_once_with(account)
  session.commit.assert_called_once()
  # The configured identity is the only account considered for promotion.
  lookup = session.exec.call_args.args[0].compile()
  assert "lower(" in str(lookup)
  assert list(lookup.params.values()) == ["admin@example.com"]


def test_account_stats_count_paid_orders_once_and_distinct_events(
  client, session, seed_event, user, admin, user_headers
):
  ticket = _paid_ticket(session, seed_event, user)
  transaction = session.get(Transaction, ticket.transaction_id)
  second_ticket = Ticket(
    **ticket.model_dump(exclude={"id", "sequence_number", "alread_used"}),
    sequence_number=2,
    alread_used=True,
  )
  session.add(second_ticket)
  session.flush()
  # A second admission for the same event must not double attendance or spending.
  ticket.alread_used = True
  session.add(ticket)
  upcoming = Event(
    **seed_event.model_dump(exclude={"id", "title", "start_date", "end_date"}),
    title="Another night",
    start_date=datetime.now(UTC) + timedelta(days=3),
    end_date=datetime.now(UTC) + timedelta(days=4),
  )
  session.add(upcoming)
  session.flush()
  _paid_ticket(session, upcoming, user)
  # A failed order and another buyer's paid order must not inflate this account.
  failed = Transaction(
    **transaction.model_dump(exclude={"id", "transaction_reference", "transaction_status"}),
    transaction_reference=f"failed-{uuid.uuid4().hex}",
    transaction_status=TransactionStatusEnum.FAILED,
  )
  session.add(failed)
  _paid_ticket(session, seed_event, admin)
  session.commit()
  response = client.get("/api/v1/users/my-stats", headers=user_headers)
  assert response.status_code == 200
  assert response.json() == {
    "total_spent": 20000,
    "events_attended": 1,
    "tickets_count": 3,
    "upcoming_events": 1,
  }


def test_profile_rejects_case_insensitive_duplicate_username(
  client, session, user, admin, user_headers
):
  admin.username = "Taken.Name"
  session.add(admin)
  session.commit()
  response = client.put(
    "/api/v1/users/edit-profile",
    headers=user_headers,
    data={"firstname": user.firstname, "lastname": user.lastname, "username": "taken.name"},
  )
  assert response.status_code == 409
  stored = session.exec(select(User).where(User.id == user.id)).one()
  assert stored.username == "test_guest"
