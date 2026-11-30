"""Additional regressions for malformed credentials and legacy catalogues."""

from datetime import UTC, datetime

import jwt
import pytest
from fastapi import HTTPException
from sqlmodel import select

from app.api.deps import _user_from_token
from app.core.config import settings
from app.core.security import ALGORITHM, create_access_token
from app.model import TicketPrice, TicketType, Transaction
from app.services import payments
from tests.test_payments import payload_for, seed_payment_event


@pytest.mark.parametrize("invalid_time", [float("inf"), float("-inf"), float("nan")])
@pytest.mark.parametrize("claim", ["exp", "iat"])
def test_nonfinite_token_times_are_rejected(session, user, invalid_time, claim):
  now = datetime.now(UTC).timestamp()
  claims = {"sub": str(user.id), "ver": 0, "typ": "access", "iat": now, "exp": now + 60}
  claims[claim] = invalid_time
  token = jwt.encode(claims, settings.SECRET_KEY, algorithm=ALGORITHM)
  with pytest.raises(HTTPException) as error:
    _user_from_token(session, token)
  assert error.value.status_code == 401


def test_account_without_password_cannot_use_access_token(session, user):
  user.password_is_set = False
  session.commit()
  token = create_access_token({"sub": str(user.id), "ver": user.auth_version})
  with pytest.raises(HTTPException) as error:
    _user_from_token(session, token)
  assert error.value.status_code == 401


def test_case_insensitive_type_lookup_uses_event_prices(session):
  # A similarly named ticket from a different event must not shadow this price.
  session.add(TicketType(name="REGULAR", title="Other event regular"))
  session.commit()
  event = seed_payment_event(session)
  transaction, _ = payments.reserve_tickets(session, payload_for(event), None)
  ticket_type = session.get(TicketType, transaction.ticket_type_id)
  assert ticket_type.name == "regular"
  assert transaction.unit_price == 5000


def test_conflicting_type_names_do_not_create_an_arbitrary_reservation(session):
  event = seed_payment_event(session)
  alternative = TicketType(name="REGULAR", title="Ambiguous regular")
  session.add(alternative)
  session.flush()
  session.add(
    TicketPrice(
      event_id=event.id,
      ticket_type_id=alternative.id,
      ticket_type_name=alternative.name,
      price=10000,
    )
  )
  session.commit()
  with pytest.raises(HTTPException) as error:
    payments.reserve_tickets(session, payload_for(event), None)
  assert error.value.status_code == 409
  assert session.exec(select(Transaction)).all() == []


def test_inactive_event_tickets_cannot_be_downloaded_or_resent(
  client,
  session,
  seed_event,
  user,
  user_headers,
):
  from tests.test_auth_users import _paid_ticket

  ticket = _paid_ticket(session, seed_event, user)
  seed_event.is_active = False
  session.commit()
  assert (
    client.get(
      f"/api/v1/users/my-tickets/{ticket.id}/qr",
      headers=user_headers,
    ).status_code
    == 409
  )
  assert (
    client.post(
      f"/api/v1/users/resend-ticket?ticket_id={ticket.id}",
      headers=user_headers,
    ).status_code
    == 409
  )
