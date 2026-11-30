"""Paid ticket downloads remain available while email delivery is deferred."""

from datetime import UTC, datetime, timedelta

import pytest
from sqlmodel import select

from app.model import BuyEventTicketIn, Ticket, TransactionStatusEnum
from app.services import payments


def _paid_transaction(session, event, user=None):
  transaction, token = payments.reserve_tickets(
    session,
    BuyEventTicketIn(
      event_id=event.id,
      firstname="Guest",
      lastname="Attendee",
      email="attendee@example.com",
      count=1,
      type="general",
    ),
    user,
  )
  reference = transaction.transaction_reference
  transaction = payments.reconcile_payment(
    session,
    reference,
    {
      "reference": reference,
      "status": "success",
      "amount": transaction.total_price * 100,
      "currency": "NGN",
    },
  )
  ticket = session.exec(select(Ticket).where(Ticket.transaction_id == transaction.id)).one()
  return transaction, token, ticket


def _download_path(transaction, ticket):
  return f"/api/v1/payments/verify/{transaction.transaction_reference}/tickets/{ticket.id}/qr"


def test_guest_download_requires_receipt_secret(client, session, seed_event):
  transaction, token, ticket = _paid_transaction(session, seed_event)
  path = _download_path(transaction, ticket)
  assert client.get(path).status_code == 403
  assert client.get(path, headers={"X-Verification-Token": "wrong"}).status_code == 403
  response = client.get(path, headers={"X-Verification-Token": token})
  assert response.status_code == 200
  assert response.content.startswith(b"\x89PNG\r\n\x1a\n")
  assert response.headers["content-type"] == "image/png"
  assert "no-store" in response.headers["cache-control"]
  assert response.headers["x-ratelimit-limit"] == "30"


def test_guest_secret_cannot_download_another_transactions_ticket(client, session, seed_event):
  first, token, _ = _paid_transaction(session, seed_event)
  _, _, other_ticket = _paid_transaction(session, seed_event)
  response = client.get(
    _download_path(first, other_ticket),
    headers={"X-Verification-Token": token},
  )
  assert response.status_code == 404


def test_account_download_requires_the_purchasing_account(
  client,
  session,
  seed_event,
  user,
  user_headers,
  admin_headers,
):
  transaction, _, ticket = _paid_transaction(session, seed_event, user)
  path = _download_path(transaction, ticket)
  assert client.get(path, headers=admin_headers).status_code == 403
  assert client.get(path, headers=user_headers).status_code == 200


@pytest.mark.parametrize("state", ["used", "revoked", "inactive", "expired", "refunded"])
def test_unusable_tickets_cannot_be_downloaded(client, session, seed_event, state):
  transaction, token, ticket = _paid_transaction(session, seed_event)
  if state == "used":
    ticket.alread_used = True
  elif state == "revoked":
    ticket.revoked = True
  elif state == "inactive":
    seed_event.is_active = False
  elif state == "expired":
    seed_event.end_date = datetime.now(UTC) - timedelta(minutes=1)
  else:
    transaction.transaction_status = TransactionStatusEnum.REFUNDED
  session.add_all([ticket, seed_event, transaction])
  session.commit()
  response = client.get(
    _download_path(transaction, ticket),
    headers={"X-Verification-Token": token},
  )
  assert response.status_code == 409
