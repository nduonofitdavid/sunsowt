"""Operational totals, private outbox metadata, and safe account recovery."""

import uuid
from datetime import timedelta

from sqlmodel import select

from app.model import (
  NotificationOutbox,
  Ticket,
  TicketPrice,
  Transaction,
  TransactionStatusEnum,
  utc_now,
)


def test_overview_counts_whole_orders_once(client, session, admin_headers, seed_event):
  price = session.exec(select(TicketPrice).where(TicketPrice.event_id == seed_event.id)).one()
  for state, count in ((TransactionStatusEnum.SUCCESSFUL, 3), (TransactionStatusEnum.FAILED, 2)):
    order = Transaction(
      event_id=seed_event.id,
      buyer_firstname="Guest",
      buyer_lastname="Attendee",
      buyer_email="guest@example.com",
      ticket_type_id=price.ticket_type_id,
      ticket_type=price.ticket_type_name,
      unit_price=5000,
      total_price=5000 * count,
      ticket_count=count,
      transaction_reference=uuid.uuid4().hex,
      transaction_status=state,
      verification_token_hash="private-payment-token",
    )
    session.add(order)
    session.flush()
    if state == TransactionStatusEnum.SUCCESSFUL:
      for sequence in range(1, 4):
        session.add(
          Ticket(
            event_id=seed_event.id,
            transaction_id=order.id,
            ticket_type_id=price.ticket_type_id,
            ticket_type=price.ticket_type_name,
            sequence_number=sequence,
            alread_used=sequence == 1,
          )
        )
  session.commit()
  response = client.get("/api/v1/admin/overview", headers=admin_headers)
  assert response.status_code == 200
  data = response.json()
  assert data["revenue"] == 15000
  assert data["successful_orders"] == 1
  assert data["total_tickets"] == data["upcoming"][0]["sold_tickets"] == 3
  assert data["checked_in_tickets"] == 1
  assert "private-payment-token" not in response.text


def test_outbox_metadata_excludes_private_context(client, session, admin_headers, user_headers):
  message = NotificationOutbox(
    to_email="guest@example.com",
    subject="Reset your password",
    template_name="password_reset.html",
    context={"reset_url": "https://example.com/private-reset-token"},
    failed_at=utc_now(),
    attempts=6,
  )
  session.add(message)
  session.commit()
  assert client.get("/api/v1/admin/notifications", headers=user_headers).status_code == 403
  response = client.get("/api/v1/admin/notifications?state=failed", headers=admin_headers)
  assert response.status_code == 200
  assert response.json()["total"] == 1
  assert response.json()["notifications"][0]["state"] == "failed"
  assert "private-reset-token" not in response.text
  assert "context" not in response.text


def test_retry_does_not_steal_active_delivery(client, session, admin_headers):
  message = NotificationOutbox(
    to_email="guest@example.com",
    subject="Your ticket",
    template_name="ticket.html",
    claimed_at=utc_now(),
    claim_token=uuid.uuid4(),
  )
  session.add(message)
  session.commit()
  response = client.post(f"/api/v1/admin/notifications/{message.id}/retry", headers=admin_headers)
  assert response.status_code == 409
  session.refresh(message)
  assert message.claim_token is not None
  message.claimed_at = utc_now() - timedelta(minutes=3)
  message.failed_at = utc_now()
  message.attempts = 6
  session.commit()
  assert (
    client.post(
      f"/api/v1/admin/notifications/{message.id}/retry", headers=admin_headers
    ).status_code
    == 200
  )
  session.refresh(message)
  assert message.attempts == 0
  assert message.failed_at is None
  assert message.claim_token is None


def test_restore_invalidates_old_credentials_once(
  client, session, admin_headers, user, user_headers
):
  user.is_disabled = True
  user.password_setup_token = "old-reset-token"
  user.password_setup_token_expires_at = utc_now() + timedelta(minutes=30)
  session.commit()
  url = f"/api/v1/admin/users/{user.id}/restore"
  assert client.post(url, headers=admin_headers).status_code == 200
  session.refresh(user)
  assert not user.is_disabled
  assert user.password_setup_token is None
  assert user.auth_version == 1
  assert client.get("/api/v1/users/me", headers=user_headers).status_code == 401
  assert client.post(url, headers=admin_headers).status_code == 200
  session.refresh(user)
  assert user.auth_version == 1
