"""Authenticated profiles, confirmed tickets, and purchase history."""

import re
import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import func, update
from sqlalchemy.exc import IntegrityError
from sqlmodel import select
from starlette.concurrency import run_in_threadpool

from app.api.deps import CurrentUser, SessionDep
from app.api.lib.helpers import generate_ticket_context
from app.cloudinary_tools import upload_profile_image
from app.core.config import settings
from app.core.datetime import as_utc
from app.core.rate_limit import limiter
from app.core.security import get_hashed_password, verify_password
from app.model import Event, Ticket, TicketPage, TicketView, Transaction, TransactionPage, TransactionStatusEnum, TransactionView, User, UserOut, UserStats, validate_password
from app.services.notifications import ensure_notifications_configured, queue_email
from app.services.tickets import ticket_qr_image

router = APIRouter(prefix="/users", tags=["users"])

def _ticket_status(ticket: Ticket, event: Event) -> str:
  if ticket.revoked:
    return "revoked"
  if ticket.alread_used:
    return "used"
  if as_utc(event.end_date) <= datetime.now(UTC):
    return "expired"
  if not event.is_active:
    return "unavailable"
  return "issued"


def _ticket_view(ticket: Ticket, event: Event, transaction: Transaction) -> TicketView:
  return TicketView(
    ticket_id=ticket.id,
    event_id=event.id,
    event_title=event.title,
    event_image=event.image_path,
    location=event.location,
    ticket_type=ticket.ticket_type,
    total_price=transaction.unit_price,
    date_created=as_utc(ticket.date_created),
    start_date=as_utc(event.start_date),
    end_date=as_utc(event.end_date),
    status=_ticket_status(ticket, event),
    already_used=bool(ticket.alread_used),
    revoked=bool(ticket.revoked),
    checked_in_at=as_utc(ticket.checked_in_at) if ticket.checked_in_at else None,
    attendee_firstname=ticket.attendee_firstname,
    attendee_lastname=ticket.attendee_lastname,
    attendee_email=ticket.attendee_email,
    transaction_reference=transaction.transaction_reference,
    qr_url=f"{settings.API_V1_STR}/users/my-tickets/{ticket.id}/qr",
  )


def _ticket_query(user_id: uuid.UUID):
  return (
    select(Ticket, Event, Transaction)
    .select_from(Ticket)
    .join(Event, Event.id == Ticket.event_id)
    .join(Transaction, Transaction.id == Ticket.transaction_id)
    .where(
      Ticket.user_id == user_id,
      Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
    )
  )


def _owned_ticket(session: SessionDep, user: User, ticket_id: uuid.UUID):
  row = session.exec(_ticket_query(user.id).where(Ticket.id == ticket_id)).first()
  if row is None:
    # Never expose whether a ticket belongs to a different account.
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
  return row


def _require_usable_ticket(ticket: Ticket, event: Event) -> None:
  if not event.is_active or _ticket_status(ticket, event) != "issued":
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="This ticket is no longer available for admission",
    )


@router.get("/me", response_model=UserOut)
def read_profile(user: CurrentUser) -> User:
  """Returns information about a user"""
  return user


@router.get("/my-stats", response_model=UserStats)
def get_user_stats(session: SessionDep, user: CurrentUser) -> UserStats:
  """Summarize confirmed purchases and admissions for the signed-in account."""
  total_spent = session.exec(
    select(func.coalesce(func.sum(Transaction.total_price), 0)).where(
      Transaction.user_id == user.id,
      Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
    )
  ).one()

  attended = func.count(func.distinct(Ticket.event_id)).filter(Ticket.alread_used.is_(True) | Ticket.checked_in_at.is_not(None))

  upcoming = func.count(func.distinct(Ticket.event_id)).filter(
    Ticket.revoked.is_(False),
    Ticket.alread_used.is_(False),
    Ticket.checked_in_at.is_(None),
    Event.is_active.is_(True),
    Event.start_date > datetime.now(UTC),
  )

  events_attended, tickets_count, upcoming_events = session.exec(
    select(attended, func.count(Ticket.id), upcoming)
    .select_from(Ticket)
    .join(Transaction, Transaction.id == Ticket.transaction_id)
    .join(Event, Event.id == Ticket.event_id)
    .where(
      Ticket.user_id == user.id,
      Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
    )
  ).one()

  return UserStats(
    total_spent=total_spent,
    events_attended=events_attended,
    tickets_count=tickets_count,
    upcoming_events=upcoming_events,
  )


@router.get("/my-tickets", response_model=TicketPage)
def get_user_tickets(session: SessionDep, user: CurrentUser, event_title: str | None = Query(default=None, max_length=256), ticket_type: str | None = Query(default=None, max_length=256), offset: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=100)) -> TicketPage:
  """Get the tickets belonging to a user"""
  query = _ticket_query(user.id)
  if event_title:
    escaped = event_title.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    query = query.where(Event.title.ilike(f"%{escaped}%", escape="\\"))
  if ticket_type:
    query = query.where(func.lower(Ticket.ticket_type) == ticket_type.lower())

  count = session.exec(select(func.count()).select_from(query.subquery())).one()
  rows = session.exec(query.order_by(Ticket.date_created.desc(), Ticket.id).offset(offset).limit(limit)).all()

  return TicketPage(
    count=count,
    offset=offset,
    limit=limit,
    tickets=[_ticket_view(*row) for row in rows],
  )


@router.get("/my-tickets/{ticket_id}", response_model=TicketView)
def get_user_ticket(session: SessionDep, user: CurrentUser, ticket_id: uuid.UUID) -> TicketView:
  """Get the particular ticket belonging to a user."""
  return _ticket_view(*_owned_ticket(session, user, ticket_id))


@router.get("/my-tickets/{ticket_id}/qr", response_class=Response)
@limiter.limit("30/minute")
def get_user_ticket_qr(request: Request, session: SessionDep, user: CurrentUser, ticket_id: uuid.UUID) -> Response:
  """Get the qr code for a ticket"""
  ticket, event, _ = _owned_ticket(session, user, ticket_id)
  _require_usable_ticket(ticket, event)
  image = ticket_qr_image(ticket.id)
  
  return Response(
    content=image,
    media_type="image/png",
    headers={
      "Cache-Control": "private, no-store",
      "Content-Disposition": f'inline; filename="sunsowt-ticket-{ticket.id}.png"',
    },
  )


@router.get("/my-transactions", response_model=TransactionPage)
def get_user_transactions(session: SessionDep, user: CurrentUser, start_date: datetime | None = None, end_date: datetime | None = None, transaction_reference: str | None = Query(default=None, max_length=500), transaction_status: TransactionStatusEnum | None = None, offset: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=100)) -> TransactionPage:
  """Get all a user's transactions"""
  if start_date and end_date and as_utc(start_date) > as_utc(end_date):
    raise HTTPException(
      status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
      detail="The start date must be before the end date",
    )

  query = (
    select(Transaction, Event.title)
    .join(Event, Event.id == Transaction.event_id)
    .where(Transaction.user_id == user.id)
  )

  if start_date:
    query = query.where(Transaction.created_at >= as_utc(start_date))
  if end_date:
    query = query.where(Transaction.created_at <= as_utc(end_date))
  if transaction_reference:
    query = query.where(Transaction.transaction_reference == transaction_reference)
  if transaction_status is not None:
    query = query.where(Transaction.transaction_status == transaction_status)

  count = session.exec(select(func.count()).select_from(query.subquery())).one()
  rows = session.exec(
    query.order_by(Transaction.created_at.desc(), Transaction.id).offset(offset).limit(limit)
  ).all()

  return TransactionPage(
    count=count,
    offset=offset,
    limit=limit,
    transactions=[
      TransactionView(
        transaction_id=transaction.id,
        event_id=transaction.event_id,
        event_title=event_title,
        ticket_type=transaction.ticket_type,
        ticket_count=transaction.ticket_count,
        unit_price=transaction.unit_price,
        total_price=transaction.total_price,
        transaction_reference=transaction.transaction_reference,
        transaction_status=transaction.transaction_status,
        created_at=as_utc(transaction.created_at),
        completed_at=as_utc(transaction.completed_at) if transaction.completed_at else None,
      )
      for transaction, event_title in rows
    ],
  )


@router.post("/resend-ticket")
@limiter.limit("3/5 minutes")
def resend_ticket_user(request: Request, response: Response, session: SessionDep, user: CurrentUser, ticket_id: uuid.UUID) -> dict[str, str]:
  """User resends a ticket to themselves"""
  ticket, event, transaction = _owned_ticket(session, user, ticket_id)
  _require_usable_ticket(ticket, event)
  ensure_notifications_configured()

  context = generate_ticket_context(
    event.image_path,
    event.title,
    event.description,
    as_utc(event.start_date),
    as_utc(event.start_date),
    event.location,
    ticket.attendee_firstname or user.firstname,
    ticket.attendee_lastname or user.lastname,
    ticket.ticket_type,
    as_utc(transaction.completed_at or ticket.date_created),
  )

  queue_email(
    session=session,
    to_email=ticket.attendee_email or user.email,
    subject="Your Sunsowt ticket",
    template_name="ticket_purchase.html",
    context=context,
    ticket_id=str(ticket.id),
  )
  session.commit()
  return {"detail": "Your ticket email has been queued for delivery."}


def _username_in_use(session: SessionDep, user_id: uuid.UUID, username: str) -> bool:
  return (
    session.exec(
      select(User.id).where(func.lower(User.username) == username, User.id != user_id)
    ).first()
    is not None
  )


def _save_profile_changes(session: SessionDep, user_id: uuid.UUID, auth_version: int, changes: dict) -> User:
  try:
    result = session.execute(
      update(User)
      .where(User.id == user_id, User.auth_version == auth_version, User.is_disabled.is_(False))
      .values(**changes)
      .execution_options(synchronize_session=False),
    )
    if result.rowcount != 1:
      session.rollback()
      raise HTTPException(409, "Your session changed. Sign in and try again.")
    session.commit()
  except IntegrityError:
    session.rollback()
    raise HTTPException(status_code=409, detail="This username is already in use") from None
  return session.get(User, user_id)


@router.put("/edit-profile", response_model=UserOut)
@limiter.limit("10/5 minutes")
async def edit_user_profile(
  request: Request,
  response: Response,
  session: SessionDep,
  user: CurrentUser,
  firstname: Annotated[str, Form(min_length=1, max_length=100)],
  lastname: Annotated[str, Form(min_length=1, max_length=100)],
  username: Annotated[str | None, Form(min_length=3, max_length=50)] = None,
  old_password: Annotated[str | None, Form(max_length=128)] = None,
  new_password: Annotated[str | None, Form(max_length=128)] = None,
  profile_image: Annotated[UploadFile | None, File()] = None,
  remove_profile_image: Annotated[bool, Form()] = False,
) -> User:
  """Edit your profile"""
  user_id, auth_version, password_hash = user.id, user.auth_version, user.hashed_password
  firstname, lastname = firstname.strip(), lastname.strip()
  if not firstname or not lastname:
    raise HTTPException(
      status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
      detail="First name and last name cannot be blank",
    )

  changes = {"firstname": firstname, "lastname": lastname}
  if username is not None:
    username = username.strip().lower()
    if not re.fullmatch(r"[a-z0-9][a-z0-9._-]{2,49}", username):
      raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail="Use 3–50 letters, numbers, dots, underscores or hyphens for your username",
      )
    if await run_in_threadpool(_username_in_use, session, user_id, username):
      raise HTTPException(status_code=409, detail="This username is already in use")
    changes["username"] = username

  if remove_profile_image and profile_image is not None:
    raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Upload a new photo or remove your current photo in separate requests")

  await run_in_threadpool(session.rollback)
  if new_password is not None or old_password is not None:
    if not new_password or not old_password:
      raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Provide both your current and new passwords")
    try:
      validate_password(new_password)
    except ValueError as exc:
      raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)) from None

    if not await run_in_threadpool(verify_password, old_password, password_hash):
      raise HTTPException(status_code=400, detail="Your current password is incorrect")

    changes.update(
      {
        "hashed_password": await run_in_threadpool(get_hashed_password, new_password),
        "auth_version": User.auth_version + 1,
        "password_is_set": True,
        "password_setup_token": None,
        "password_setup_token_expires_at": None,
      }
    )

  if profile_image is not None:
    image = await profile_image.read(5 * 1024 * 1024 + 1)
    if len(image) > 5 * 1024 * 1024:
      raise HTTPException(status_code=413, detail="Profile images must be 5 MiB or smaller")
    changes["image_path"] = await upload_profile_image(image, firstname, lastname)
  elif remove_profile_image:
    changes["image_path"] = None

  return await run_in_threadpool(_save_profile_changes, session, user_id, auth_version, changes)
