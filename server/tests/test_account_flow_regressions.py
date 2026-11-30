"""Cross-layer regressions for stale logins, safe preview, and inactive events."""

from sqlmodel import Session, select

from app import crud
from app.core.security import get_hashed_password, verify_password
from app.model import User
from tests.test_auth_users import _paid_ticket


def test_stale_login_cannot_overwrite_a_new_password_or_mint_a_new_session(
  client,
  db_engine,
  user,
  monkeypatch,
):
  new_hash = get_hashed_password("NewStrongPassword123!")

  async def authenticate_then_change(session, email, password):
    stale = session.exec(select(User).where(User.id == user.id)).one()
    with Session(db_engine) as concurrent:
      current = concurrent.get(User, user.id)
      current.hashed_password = new_hash
      current.auth_version += 1
      concurrent.add(current)
      concurrent.commit()
    return stale

  monkeypatch.setattr(crud, "authenticate", authenticate_then_change)
  response = client.post(
    "/api/v1/auth/login/access-token",
    data={
      "username": user.email,
      "password": "StrongPassword123!",
    },
  )
  assert response.status_code == 401
  with Session(db_engine) as session:
    stored = session.get(User, user.id)
    assert stored.auth_version == 1
    assert verify_password("NewStrongPassword123!", stored.hashed_password)


def test_ticket_preview_is_read_only_and_admin_only(
  client,
  session,
  seed_event,
  user,
  user_headers,
  admin_headers,
):
  ticket = _paid_ticket(session, seed_event, user)
  path = f"/api/v1/admin/tickets/{ticket.id}"
  assert client.get(path, headers=user_headers).status_code == 403
  response = client.get(path, headers=admin_headers)
  assert response.status_code == 200
  data = response.json()
  assert data["event_title"] == seed_event.title
  assert data["is_payment_successful"] is True
  assert data["already_used"] is False
  assert "verification_token_hash" not in response.text
  session.refresh(ticket)
  assert ticket.alread_used is False


def test_inactive_ticket_is_not_labelled_ready_for_admission(
  client,
  session,
  seed_event,
  user,
  user_headers,
):
  ticket = _paid_ticket(session, seed_event, user)
  seed_event.is_active = False
  session.add(seed_event)
  session.commit()
  response = client.get(f"/api/v1/users/my-tickets/{ticket.id}", headers=user_headers)
  assert response.status_code == 200
  assert response.json()["status"] == "unavailable"


def test_validation_errors_do_not_echo_submitted_passwords(client):
  secret = "private"
  response = client.post(
    "/api/v1/auth/sign-up",
    json={
      "firstname": "Test",
      "lastname": "Guest",
      "email": "guest@example.com",
      "password": secret,
    },
  )
  assert response.status_code == 422
  assert secret not in response.text
