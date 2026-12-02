"""Authenticated purchase groups, recipient assignment and invitation acceptance."""

import uuid

from fastapi import APIRouter, Query, Request, Response

from app.api.deps import CurrentUser, SessionDep
from app.core.rate_limit import limiter
from app.model import AttendeeIn, OrderDetail, OrderPage, TicketClaimIn, TicketView
from app.services import orders

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/my-orders", response_model=OrderPage)
def get_orders(
  session: SessionDep,
  user: CurrentUser,
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=20, ge=1, le=100),
) -> OrderPage:
  return orders.list_orders(session, user, offset, limit)


@router.get("/my-orders/{order_id}", response_model=OrderDetail)
def get_order(session: SessionDep, user: CurrentUser, order_id: uuid.UUID) -> OrderDetail:
  return orders.get_order(session, user, order_id)


@router.patch("/my-orders/{order_id}/tickets/{ticket_id}/recipient", response_model=TicketView)
@limiter.limit("20/minute")
def assign_recipient(
  request: Request,
  response: Response,
  session: SessionDep,
  user: CurrentUser,
  order_id: uuid.UUID,
  ticket_id: uuid.UUID,
  attendee: AttendeeIn,
) -> TicketView:
  return orders.assign_recipient(session, user, order_id, ticket_id, attendee)


@router.post("/claim-ticket", response_model=TicketView)
@limiter.limit("10/minute")
def claim_ticket(
  request: Request,
  response: Response,
  session: SessionDep,
  user: CurrentUser,
  invitation: TicketClaimIn,
) -> TicketView:
  return orders.claim_ticket(session, user, invitation.token)
