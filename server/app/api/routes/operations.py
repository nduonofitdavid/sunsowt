"""Bounded operational views for the administrator dashboard."""

import uuid
from datetime import datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import case, func, or_
from sqlmodel import select

from app.api.deps import AdminDep, SessionDep, get_admin_user
from app.core.datetime import as_utc
from app.model import AdminAction, Event, EventRecord, NotificationOutbox, Ticket, Transaction, TransactionStatusEnum, User, utc_now, ActivityPage, ActivityView, NotificationPage, NotificationState, NotificationView, OperationalTicket, OperationalTicketPage, RecentTransaction, UpcomingEvent, Overview, TicketStatus

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_admin_user)])

def _activity_query():
  return (
    select(EventRecord, Event.title, User.username)
    .join(Event, Event.id == EventRecord.event_id)
    .outerjoin(User, User.id == EventRecord.performed_by)
  )

def _activity_view(record: EventRecord, title: str, actor: str | None) -> ActivityView:
  return ActivityView(
    id=record.id,
    event_id=record.event_id,
    event_title=title,
    action=AdminAction(record.action_type).name.lower(),
    description=record.description,
    performed_at=as_utc(record.performed_at),
    actor_name=actor,
  )


def _notification_state():
  return case(
    (NotificationOutbox.sent_at.is_not(None), "sent"),
    (NotificationOutbox.failed_at.is_not(None), "failed"),
    else_="pending",
  )


def _ticket_status(now: datetime):
  return case(
    (Ticket.revoked.is_(True), "revoked"),
    (Ticket.alread_used.is_(True), "used"),
    (Event.end_date <= now, "expired"),
    (Event.is_active.is_(False), "unavailable"),
    (Transaction.transaction_status != TransactionStatusEnum.SUCCESSFUL, "unavailable"),
    else_="issued",
  )


@router.get("/overview", response_model=Overview)
def get_overview(session: SessionDep) -> Overview:
  """Aggregate whole orders once, without multiplying revenue by ticket joins."""
  now = utc_now()
  successful = Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL
  revenue, successful_orders, review_orders = session.exec(
    select(
      func.coalesce(func.sum(Transaction.total_price).filter(successful), 0),
      func.count().filter(successful),
      func.count().filter(Transaction.transaction_status == TransactionStatusEnum.REVIEW_REQUIRED),
    ).select_from(Transaction)
  ).one()
  total_events, active_events, upcoming_events = session.exec(
    select(
      func.count(),
      func.count().filter(Event.is_active.is_(True)),
      func.count().filter(Event.is_active.is_(True), Event.end_date > now),
    ).select_from(Event)
  ).one()
  total_users, active_users = session.exec(
    select(func.count(), func.count().filter(User.is_disabled.is_(False))).select_from(User)
  ).one()
  total_tickets, checked_in = session.exec(
    select(func.count(), func.count().filter(Ticket.alread_used.is_(True))).select_from(Ticket)
  ).one()
  pending_notifications, failed_notifications = session.exec(
    select(
      func.count().filter(
        NotificationOutbox.sent_at.is_(None), NotificationOutbox.failed_at.is_(None)
      ),
      func.count().filter(
        NotificationOutbox.sent_at.is_(None), NotificationOutbox.failed_at.is_not(None)
      ),
    ).select_from(NotificationOutbox)
  ).one()

  sold = (
    select(
      Transaction.event_id,
      func.sum(Transaction.ticket_count).label("sold_tickets"),
    )
    .where(successful)
    .group_by(Transaction.event_id)
    .subquery()
  )
  admissions = (
    select(Ticket.event_id, func.count().label("checked_in_tickets"))
    .where(Ticket.alread_used.is_(True))
    .group_by(Ticket.event_id)
    .subquery()
  )
  upcoming = session.exec(
    select(
      Event,
      func.coalesce(sold.c.sold_tickets, 0),
      func.coalesce(admissions.c.checked_in_tickets, 0),
    )
    .outerjoin(sold, sold.c.event_id == Event.id)
    .outerjoin(admissions, admissions.c.event_id == Event.id)
    .where(Event.is_active.is_(True), Event.end_date > now)
    .order_by(Event.start_date, Event.id)
    .limit(5)
  ).all()
  recent_transactions = session.exec(
    select(Transaction, Event.title)
    .join(Event, Event.id == Transaction.event_id)
    .order_by(Transaction.created_at.desc(), Transaction.id)
    .limit(6)
  ).all()
  activity = session.exec(
    _activity_query().order_by(EventRecord.performed_at.desc(), EventRecord.id).limit(6)
  ).all()
  
  return Overview(
    revenue=revenue,
    successful_orders=successful_orders,
    total_events=total_events,
    active_events=active_events,
    upcoming_events=upcoming_events,
    total_users=total_users,
    active_users=active_users,
    total_tickets=total_tickets,
    checked_in_tickets=checked_in,
    pending_notifications=pending_notifications,
    failed_notifications=failed_notifications,
    review_required_orders=review_orders,
    recent_transactions=[
      RecentTransaction(
        id=transaction.id,
        event_title=title,
        buyer_email=transaction.buyer_email,
        total_price=transaction.total_price,
        ticket_count=transaction.ticket_count,
        status=transaction.transaction_status,
        created_at=as_utc(transaction.created_at),
      )
      for transaction, title in recent_transactions
    ],
    upcoming=[
      UpcomingEvent(
        **event.model_dump(
          include={"id", "title", "start_date", "end_date", "location", "is_active", "ticket_count"}
        ),
        sold_tickets=sold_count,
        checked_in_tickets=admission_count,
      )
      for event, sold_count, admission_count in upcoming
    ],
    activity=[_activity_view(*row) for row in activity],
  )


@router.get("/activity", response_model=ActivityPage)
def get_activity(session: SessionDep, event_id: uuid.UUID | None = None, offset: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=100)) -> ActivityPage:
  query = _activity_query()
  if event_id is not None:
    query = query.where(EventRecord.event_id == event_id)

  total = session.exec(select(func.count()).select_from(query.subquery())).one()
  rows = session.exec(query.order_by(EventRecord.performed_at.desc(), EventRecord.id).offset(offset).limit(limit)).all()

  return ActivityPage(total=total, offset=offset, limit=limit, activity=[_activity_view(*row) for row in rows])


@router.get("/operations/tickets", response_model=OperationalTicketPage)
def get_operational_tickets(session: SessionDep, event_id: uuid.UUID | None = None, status: TicketStatus | None = None, search: str | None = Query(default=None, max_length=256), offset: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=100)) -> OperationalTicketPage:
  ticket_status = _ticket_status(utc_now())
  query = (
    select(Ticket, Event, Transaction, ticket_status)
    .select_from(Ticket)
    .join(Event, Event.id == Ticket.event_id)
    .join(Transaction, Transaction.id == Ticket.transaction_id)
  )
  if event_id is not None:
    query = query.where(Ticket.event_id == event_id)
  if status is not None:
    query = query.where(ticket_status == status)
  if search and search.strip():
    term = search.strip()
    query = query.where(
      or_(
        Event.title.icontains(term, autoescape=True),
        Ticket.attendee_email.icontains(term, autoescape=True),
        Ticket.attendee_firstname.icontains(term, autoescape=True),
        Ticket.attendee_lastname.icontains(term, autoescape=True),
        Transaction.transaction_reference.icontains(term, autoescape=True),
      )
    )

  total = session.exec(select(func.count()).select_from(query.subquery())).one()
  rows = session.exec(query.order_by(Ticket.date_created.desc(), Ticket.id).offset(offset).limit(limit)).all()

  return OperationalTicketPage(
    total=total,
    offset=offset,
    limit=limit,
    tickets=[
      OperationalTicket(
        id=ticket.id,
        event_id=event.id,
        event_title=event.title,
        event_start_date=as_utc(event.start_date),
        attendee_name=" ".join(filter(None, [ticket.attendee_firstname, ticket.attendee_lastname])),
        attendee_email=ticket.attendee_email,
        ticket_type=ticket.ticket_type,
        transaction_reference=transaction.transaction_reference,
        status=current_status,
        payment_successful=transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
        checked_in_at=as_utc(ticket.checked_in_at) if ticket.checked_in_at else None,
      )
      for ticket, event, transaction, current_status in rows
    ],
  )


@router.get("/notifications", response_model=NotificationPage)
def get_notifications(session: SessionDep, state: NotificationState | None = None, search: str | None = Query(default=None, max_length=256), offset: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=100)) -> NotificationPage:
  """List delivery metadata, excluding reset links, ticket URLs, and provider details."""
  notification_state = _notification_state()
  query = select(NotificationOutbox, notification_state)
  if state is not None:
    query = query.where(notification_state == state)
  if search and search.strip():
    term = search.strip()
    query = query.where(
      or_(
        NotificationOutbox.to_email.icontains(term, autoescape=True),
        NotificationOutbox.subject.icontains(term, autoescape=True),
      )
    )

  total = session.exec(select(func.count()).select_from(query.subquery())).one()
  rows = session.exec(query.order_by(NotificationOutbox.created_at.desc(), NotificationOutbox.id).offset(offset).limit(limit)).all()

  return NotificationPage(
    total=total,
    offset=offset,
    limit=limit,
    notifications=[
      NotificationView(
        id=message.id,
        to_email=message.to_email,
        subject=message.subject,
        template_name=message.template_name,
        created_at=as_utc(message.created_at),
        available_at=as_utc(message.available_at),
        sent_at=as_utc(message.sent_at) if message.sent_at else None,
        attempts=message.attempts,
        state=current_state,
      )
      for message, current_state in rows
    ],
  )


@router.post("/notifications/{notification_id}/retry")
def retry_notification(session: SessionDep, notification_id: uuid.UUID):
  """Requeue unsent mail without racing an active delivery claim."""
  message = session.exec(select(NotificationOutbox).where(NotificationOutbox.id == notification_id).with_for_update()).first()
  if message is None:
    raise HTTPException(404, "Notification not found")
  if message.sent_at is not None:
    raise HTTPException(409, "This notification has already been sent")
  
  now = utc_now()
  if message.claimed_at is not None and as_utc(message.claimed_at) > now - timedelta(minutes=2):
    raise HTTPException(409, "This notification is being delivered. Please try again shortly.")
  
  message.attempts = 0
  message.last_error = None
  message.failed_at = None
  message.available_at = now
  message.claimed_at = None
  message.claim_token = None
  
  session.add(message)
  session.commit()
  session.info["notifications_queued"] = True

  return {"message": "Notification queued for delivery", "id": message.id}


@router.post("/notifications/dispatch")
def dispatch_notifications(session: SessionDep):
  """Schedule a bounded delivery batch after the administrator response."""
  session.info["notifications_queued"] = True
  return {"message": "Pending notification delivery scheduled"}


@router.post("/users/{user_id}/restore")
def restore_user(session: SessionDep, user_id: uuid.UUID, admin: AdminDep):
  """Restore access while invalidating credentials issued before suspension."""
  user = session.exec(select(User).where(User.id == user_id).with_for_update()).first()
  if user is None:
    raise HTTPException(404, "User not found")
  if user.is_disabled:
    user.is_disabled = False
    user.auth_version += 1
    user.password_setup_token = None
    user.password_setup_token_expires_at = None
    session.add(user)
    session.commit()
  return {"message": "User restored successfully", "id": user.id, "is_disabled": False}
