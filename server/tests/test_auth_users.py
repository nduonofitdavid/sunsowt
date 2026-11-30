"""Regression coverage for account security and ticket ownership."""

import hashlib
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import parse_qs, urlparse

import jwt
import pytest
from sqlmodel import select

from app.api.routes import auth
from app.core.config import settings
from app.core.security import ALGORITHM, create_access_token
from app.model import (
  NotificationOutbox,
  Ticket,
  TicketType,
  Transaction,
  TransactionStatusEnum,
  User,
)


def _paid_ticket(session, event, owner: User) -> Ticket:
  ticket_type = session.exec(select(TicketType).where(TicketType.name == "general")).one()
  transaction = Transaction(
    user_id=owner.id,
    event_id=event.id,
    buyer_firstname=owner.firstname,
    buyer_lastname=owner.lastname,
    buyer_email=owner.email,
    ticket_type_id=ticket_type.id,
    ticket_type="General Admission",
    unit_price=5000,
    total_price=10000,
    ticket_count=2,
    transaction_reference=f"test-{uuid.uuid4().hex}",
    transaction_status=TransactionStatusEnum.SUCCESSFUL,
    completed_at=datetime.now(UTC),
  )
  session.add(transaction)
  session.flush()
  ticket = Ticket(
    event_id=event.id,
    transaction_id=transaction.id,
    ticket_type_id=ticket_type.id,
    ticket_type="General Admission",
    user_id=owner.id,
    attendee_firstname=owner.firstname,
    attendee_lastname=owner.lastname,
    attendee_email=owner.email,
  )
  session.add(ticket)
  session.commit()
  session.refresh(ticket)
  return ticket


def test_unknown_email_and_disabled_account_have_generic_login_error(client, session, user):
  unknown = client.post(
    "/api/v1/auth/login/access-token",
    data={
      "username": "unknown@example.com",
      "password": "StrongPassword123!",
    },
  )
  user.is_disabled = True
  session.add(user)
  session.commit()
  disabled = client.post(
    "/api/v1/auth/login/access-token",
    data={
      "username": user.email,
      "password": "StrongPassword123!",
    },
  )
  assert unknown.status_code == disabled.status_code == 401
  assert unknown.json() == disabled.json()


def test_signup_returns_only_public_account_fields(client):
  response = client.post(
    "/api/v1/auth/sign-up",
    json={
      "firstname": "  New  ",
      "lastname": "Guest",
      "email": "NEW@example.com",
      "password": "StrongPassword123!",
    },
  )
  assert response.status_code == 201
  data = response.json()
  assert data["firstname"] == "New"
  assert data["email"] == "new@example.com"
  assert set(data) == {"id", "firstname", "lastname", "username", "email", "image_path"}


@pytest.mark.parametrize(
  "claims",
  [
    {},
    {"sub": "not-a-uuid", "ver": 0},
    {"sub": str(uuid.uuid4()), "ver": 0},
    {"sub": str(uuid.uuid4()), "ver": "0"},
  ],
)
def test_malformed_or_nonexistent_user_tokens_are_unauthorized(client, claims):
  token = create_access_token(claims)
  response = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
  assert response.status_code == 401
  assert response.headers["www-authenticate"] == "Bearer"


def test_missing_expiry_is_unauthorized(client, user):
  token = jwt.encode(
    {"sub": str(user.id), "ver": 0, "typ": "access", "iat": datetime.now(UTC)},
    settings.SECRET_KEY,
    algorithm=ALGORITHM,
  )
  assert (
    client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
  )


@pytest.mark.parametrize("authorization", ["Bearer not-a-token", "Basic credentials", "Bearer"])
def test_invalid_optional_authentication_does_not_downgrade_to_guest(client, authorization):
  response = client.get(
    "/api/v1/payments/verify/reference-that-does-not-exist",
    headers={"Authorization": authorization},
  )
  assert response.status_code == 401


def test_disabled_account_cannot_use_existing_token(client, session, user, user_headers):
  user.is_disabled = True
  session.add(user)
  session.commit()
  assert client.get("/api/v1/users/me", headers=user_headers).status_code == 401


def test_current_profile_does_not_expose_secrets(client, user_headers):
  response = client.get("/api/v1/users/me", headers=user_headers)
  assert response.status_code == 200
  assert "hashed_password" not in response.json()
  assert "password_setup_token" not in response.json()
  assert "auth_version" not in response.json()


def test_reset_link_contains_token_is_single_use_and_revokes_sessions(
  client, session, user, user_headers, monkeypatch
):
  # Exercise the reset logic through a future delivery adapter without sending email.
  monkeypatch.setattr(auth, "ensure_notifications_configured", lambda: None)
  response = client.post("/api/v1/auth/reset-password", json={"email": user.email})
  assert response.status_code == 200
  notice = session.exec(
    select(NotificationOutbox).where(NotificationOutbox.template_name == "password_reset.html"),
  ).one()
  token = parse_qs(urlparse(notice.context["reset_url"]).query)["token"][0]
  session.refresh(user)
  assert user.password_setup_token == hashlib.sha256(token.encode()).hexdigest()
  assert user.password_setup_token != token
  payload = {"token": token, "password": "AnotherStrongPassword123!"}
  assert client.post("/api/v1/auth/setup-password", json=payload).status_code == 200
  assert client.post("/api/v1/auth/setup-password", json=payload).status_code == 400
  assert client.get("/api/v1/users/me", headers=user_headers).status_code == 401
  assert (
    client.post(
      "/api/v1/auth/login/access-token",
      data={
        "username": user.email,
        "password": payload["password"],
      },
    ).status_code
    == 200
  )


def test_reset_response_does_not_disclose_whether_email_exists(client, user, monkeypatch):
  monkeypatch.setattr(auth, "ensure_notifications_configured", lambda: None)
  known = client.post("/api/v1/auth/reset-password", json={"email": user.email})
  unknown = client.post("/api/v1/auth/reset-password", json={"email": "missing@example.com"})
  assert known.status_code == unknown.status_code == 200
  assert known.json() == unknown.json()


def test_unconfigured_reset_delivery_has_the_same_response_for_all_emails(client, user):
  known = client.post("/api/v1/auth/reset-password", json={"email": user.email})
  unknown = client.post("/api/v1/auth/reset-password", json={"email": "missing@example.com"})
  assert known.status_code == unknown.status_code == 503
  assert known.json() == unknown.json()


def test_expired_reset_token_is_rejected(client, session, user):
  raw_token = "a" * 48
  user.password_setup_token = hashlib.sha256(raw_token.encode()).hexdigest()
  user.password_setup_token_expires_at = datetime.now(UTC) - timedelta(minutes=1)
  session.add(user)
  session.commit()
  response = client.post(
    "/api/v1/auth/setup-password",
    json={
      "token": raw_token,
      "password": "AnotherStrongPassword123!",
    },
  )
  assert response.status_code == 400


def test_profile_cannot_change_password_without_current_password(client, user_headers):
  response = client.put(
    "/api/v1/users/edit-profile",
    headers=user_headers,
    data={
      "firstname": "Updated",
      "lastname": "Guest",
      "new_password": "AnotherStrongPassword123!",
    },
  )
  assert response.status_code == 422


def test_profile_validates_new_password_and_revokes_old_tokens(client, user_headers):
  weak = client.put(
    "/api/v1/users/edit-profile",
    headers=user_headers,
    data={
      "firstname": "Updated",
      "lastname": "Guest",
      "old_password": "StrongPassword123!",
      "new_password": "short",
    },
  )
  assert weak.status_code == 422
  changed = client.put(
    "/api/v1/users/edit-profile",
    headers=user_headers,
    data={
      "firstname": "Updated",
      "lastname": "Guest",
      "old_password": "StrongPassword123!",
      "new_password": "AnotherStrongPassword123!",
    },
  )
  assert changed.status_code == 200
  assert changed.json()["firstname"] == "Updated"
  assert "hashed_password" not in changed.json()
  assert client.get("/api/v1/users/me", headers=user_headers).status_code == 401


def test_logout_invalidates_access_token(client, user_headers):
  assert client.post("/api/v1/auth/logout", headers=user_headers).status_code == 200
  assert client.get("/api/v1/users/me", headers=user_headers).status_code == 401


def test_login_rate_limit_returns_retry_after(client):
  for _ in range(10):
    response = client.post(
      "/api/v1/auth/login/access-token",
      data={
        "username": "missing@example.com",
        "password": "IncorrectPassword123!",
      },
    )
    assert response.status_code == 401
  limited = client.post(
    "/api/v1/auth/login/access-token",
    data={
      "username": "missing@example.com",
      "password": "IncorrectPassword123!",
    },
  )
  assert limited.status_code == 429
  assert int(limited.headers["retry-after"]) > 0


def test_ticket_wallet_uses_per_admission_price_and_owner_only_access(
  client,
  session,
  seed_event,
  user,
  admin,
  user_headers,
  admin_headers,
):
  ticket = _paid_ticket(session, seed_event, user)
  response = client.get("/api/v1/users/my-tickets", headers=user_headers)
  assert response.status_code == 200
  data = response.json()
  assert data["count"] == 1
  assert data["tickets"][0]["ticket_count"] == 1
  assert data["tickets"][0]["total_price"] == 5000
  assert data["tickets"][0]["status"] == "issued"
  detail = f"/api/v1/users/my-tickets/{ticket.id}"
  assert client.get(detail, headers=admin_headers).status_code == 404
  assert client.get(f"{detail}/qr", headers=admin_headers).status_code == 404
  assert (
    client.post(
      f"/api/v1/users/resend-ticket?ticket_id={ticket.id}", headers=admin_headers
    ).status_code
    == 404
  )
  qr = client.get(f"{detail}/qr", headers=user_headers)
  assert qr.status_code == 200
  assert qr.headers["content-type"] == "image/png"
  assert qr.content.startswith(b"\x89PNG")
  assert qr.headers["cache-control"] == "private, no-store"


def test_used_ticket_cannot_be_downloaded_or_resent(
  client, session, seed_event, user, user_headers
):
  ticket = _paid_ticket(session, seed_event, user)
  ticket.alread_used = True
  session.add(ticket)
  session.commit()
  assert (
    client.get(f"/api/v1/users/my-tickets/{ticket.id}/qr", headers=user_headers).status_code == 409
  )
  assert (
    client.post(
      f"/api/v1/users/resend-ticket?ticket_id={ticket.id}", headers=user_headers
    ).status_code
    == 409
  )


def test_transactions_route_and_pagination_validation(
  client, session, seed_event, user, user_headers
):
  _paid_ticket(session, seed_event, user)
  response = client.get("/api/v1/users/my-transactions", headers=user_headers)
  assert response.status_code == 200
  assert response.json()["count"] == 1
  assert response.json()["transactions"][0]["total_price"] == 10000
  assert client.get("/api/v1/users/my-tickets?offset=-1", headers=user_headers).status_code == 422
  assert (
    client.get("/api/v1/users/my-transactions?limit=0", headers=user_headers).status_code == 422
  )
  assert (
    client.get(
      "/api/v1/users/my-transactions?transaction_status=99", headers=user_headers
    ).status_code
    == 422
  )
