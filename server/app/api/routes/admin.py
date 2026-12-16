"""Administrative event, customer, and ticket operations."""

import uuid
from datetime import UTC, datetime
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import (
  APIRouter,
  Body,
  Depends,
  File,
  HTTPException,
  Query,
  Request,
  Response,
  UploadFile,
  status,
)
from sqlalchemy import or_, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select
from starlette.concurrency import run_in_threadpool

from app.api.deps import SessionDep, get_admin_user
from app.api.routes.events import event_payload
from app.cloudinary_tools import MAX_IMAGE_BYTES, upload_event_image
from app.core.datetime import as_utc
from app.core.rate_limit import limiter
from app.model import (
  AdminAction,
  AdminUserOut,
  ContactUs,
  Event,
  EventGalleryIn,
  EventInPayload,
  EventOptionsPage,
  EventRecord,
  EventResponseAdmin,
  EventType,
  EventTypeIn,
  RevokeXReissueTicketIn,
  Ticket,
  TicketHistory,
  TicketPrice,
  TicketPriceIn,
  TicketStateEnum,
  TicketType,
  TicketTypeIn,
  Transaction,
  TransactionStatusEnum,
  User,
  utc_now,
)
from app.services.notifications import queue_email
from app.services.payments import lock_event, occupied_capacity
from app.services.ticket_delivery import recipient_ticket_url
from app.services.tickets import validate_ticket_qr

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_admin_user)])

AdminUser = Annotated[User, Depends(get_admin_user)]
DATETIME_FORMAT = "%A, %B %d, %Y at %H:%M WAT"


def _commit(session: Session) -> None:
  """Roll back conflicts without returning database internals to clients."""
  try:
    session.commit()
  except IntegrityError as exc:
    session.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="A conflicting record already exists"
    ) from exc


def _flush(session: Session) -> None:
  """Persist dependent keys without committing a partial event change."""
  try:
    session.flush()
  except IntegrityError as exc:
    session.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="A conflicting record already exists"
    ) from exc


def _record_event_action(
  session: Session, event: Event, admin: User, action: AdminAction, description: str
) -> None:
  """Stage an audit entry in the same transaction as its event change."""
  session.add(
    EventRecord(
      performed_by=admin.id,
      action_type=action,
      event_id=event.id,
      description=description[:256],
    )
  )


def _get_event_type(session: Session, name: str) -> EventType:
  event_type = session.exec(select(EventType).where(EventType.name == name)).first()
  if event_type is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event type does not exist")
  return event_type


def _validate_prices(session: Session, prices: list[TicketPriceIn]) -> dict[uuid.UUID, TicketType]:
  ids = [price.ticket_type_id for price in prices]
  if len(ids) != len(set(ids)):
    raise HTTPException(
      status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Duplicate ticket types in prices"
    )

  ticket_types = {
    item.id: item for item in session.exec(select(TicketType).where(TicketType.id.in_(ids))).all()
  }
  if len(ticket_types) != len(ids):
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND, detail="One or more ticket types do not exist"
    )
  return ticket_types


def _add_prices(
  session: Session,
  event_id: uuid.UUID,
  prices: list[TicketPriceIn],
  ticket_types: dict[uuid.UUID, TicketType],
) -> None:
  for price in prices:
    session.add(
      TicketPrice(
        event_id=event_id,
        ticket_type_id=price.ticket_type_id,
        ticket_type_name=ticket_types[price.ticket_type_id].name,
        price=price.price,
        date_created=datetime.now(UTC),
      )
    )


@router.get("/events", response_model=list[EventResponseAdmin])
def get_events_admin(
  session: SessionDep,
  title: str | None = Query(default=None, max_length=256),
  event_type: str | None = Query(default=None, max_length=20),
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=100, ge=1, le=100),
):
  """Retrieve all events"""
  query = (
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .order_by(Event.start_date.desc(), Event.id)
  )

  if title and title.strip():
    query = query.where(Event.title.icontains(title.strip(), autoescape=True))
  if event_type and event_type.strip():
    query = query.where(EventType.name.icontains(event_type.strip(), autoescape=True))

  return [event_payload(*row) for row in session.exec(query.offset(offset).limit(limit)).all()]


@router.get("/events/options", response_model=EventOptionsPage)
def get_event_options(
  session: SessionDep,
  search: str | None = Query(default=None, max_length=256),
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=20, ge=1, le=50),
):
  """Search lightweight event labels, including disabled events used by past tickets."""
  query = select(Event.id, Event.title).order_by(Event.start_date.desc(), Event.id)
  if search and search.strip():
    query = query.where(Event.title.icontains(search.strip(), autoescape=True))
  rows = session.exec(query.offset(offset).limit(limit + 1)).all()
  return {
    "events": [{"id": row.id, "title": row.title} for row in rows[:limit]],
    "offset": offset,
    "limit": limit,
    "has_more": len(rows) > limit,
  }


@router.get("/events/ticket-types", response_model=list[TicketType])
def get_ticket_types(
  session: SessionDep,
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=100, ge=1, le=100),
):
  """Retrieve all ticket types"""
  return session.exec(
    select(TicketType).order_by(TicketType.name).offset(offset).limit(limit)
  ).all()


@router.get("/events/event-types", response_model=list[EventType])
def get_event_types(
  session: SessionDep,
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=100, ge=1, le=100),
):
  """Retrieve all event types"""
  return session.exec(select(EventType).order_by(EventType.name).offset(offset).limit(limit)).all()


@router.post("/events/upload-image", status_code=201)
@limiter.limit("30/5 minutes")
async def upload_event_cover(
  request: Request, response: Response, session: SessionDep, image: Annotated[UploadFile, File()]
) -> dict[str, str]:
  """Upload an event cover or gallery photo; only its secure URL is returned."""
  await run_in_threadpool(session.rollback)
  try:
    data = await image.read(MAX_IMAGE_BYTES + 1)
  finally:
    await image.close()
  return {"image_path": await upload_event_image(data)}


@router.get("/events/{id}", response_model=EventResponseAdmin)
def get_single_event(session: SessionDep, id: uuid.UUID):
  """Retrieve a single event, including disabled events and their retained prices."""
  row = session.exec(
    select(Event, EventType.name)
    .join(EventType, EventType.id == Event.event_type)
    .options(selectinload(Event.prices))
    .where(Event.id == id)
  ).first()

  if row is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
  return event_payload(*row)


@router.post("/events/create", status_code=201)
def create_event_admin(session: SessionDep, admin_user: AdminUser, event: EventInPayload):
  """Create an event"""
  event_type = _get_event_type(session, event.event_type)
  ticket_types = _validate_prices(session, event.prices)
  new_event = Event(
    **event.model_dump(exclude={"prices", "event_type"}),
    event_type=event_type.id,
    created_by=admin_user.id,
  )

  session.add(new_event)
  _flush(session)
  _add_prices(session, new_event.id, event.prices, ticket_types)
  _record_event_action(
    session, new_event, admin_user, AdminAction.CREATED, f"Created event: {new_event.title}"
  )
  _commit(session)

  return {"message": "Event created successfully", "id": new_event.id}


@router.post("/events/add-price/{event_id}", status_code=201)
def add_event_price(
  session: SessionDep,
  admin_user: AdminUser,
  event_id: uuid.UUID,
  prices: Annotated[list[TicketPriceIn], Body(min_length=1, max_length=100)],
):
  """Add prices to an already created event"""
  ticket_types = _validate_prices(session, prices)
  event = lock_event(session, event_id)
  if event is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
  existing = set(
    session.exec(select(TicketPrice.ticket_type_id).where(TicketPrice.event_id == event_id)).all()
  )
  if existing.intersection(ticket_types):
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="A price already exists for a requested ticket type",
    )
  _add_prices(session, event_id, prices, ticket_types)
  _record_event_action(
    session, event, admin_user, AdminAction.EDITED, f"Added prices to event: {event.title}"
  )
  _commit(session)

  return {"message": "Prices added successfully"}


@router.put("/events/edit/{id}")
def edit_event(
  session: SessionDep, id: uuid.UUID, admin_user: AdminUser, edited_event: EventInPayload
):
  """Edit an event and record the change in the same transaction."""
  event_type = _get_event_type(session, edited_event.event_type)
  ticket_types = _validate_prices(session, edited_event.prices)
  event = lock_event(session, id)
  if event is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

  now = utc_now()
  if edited_event.ticket_count < occupied_capacity(session, id, now):
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="Capacity cannot be lower than sold and reserved tickets",
    )

  existing = {
    price.ticket_type_id: price
    for price in session.exec(select(TicketPrice).where(TicketPrice.event_id == id)).all()
  }

  incoming = {price.ticket_type_id: price for price in edited_event.prices}
  protected_types = set(
    session.exec(
      select(Transaction.ticket_type_id).where(
        Transaction.event_id == id,
        or_(
          Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
          (Transaction.transaction_status == TransactionStatusEnum.ONGOING)
          & (Transaction.reservation_expires_at > now),
        ),
      )
    ).all()
  )

  protected_types.update(
    session.exec(select(Ticket.ticket_type_id).where(Ticket.event_id == id)).all()
  )
  for type_id, price in existing.items():
    requested = incoming.get(type_id)
    if type_id in protected_types and (requested is None or requested.price != price.price):
      raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="Prices with issued or reserved tickets cannot be changed or removed",
      )

  # Validate every invariant before modifying any row; prices and event commit together.
  excluded = {"prices", "event_type"}
  if "gallery_images" not in edited_event.model_fields_set:
    excluded.add("gallery_images")
  for name, value in edited_event.model_dump(exclude=excluded).items():
    setattr(event, name, value)
  event.event_type = event_type.id
  for type_id, price in existing.items():
    if type_id not in incoming:
      session.delete(price)

  new_prices = []
  for type_id, price in incoming.items():
    if type_id in existing:
      existing[type_id].price = price.price
      existing[type_id].ticket_type_name = ticket_types[type_id].name
    else:
      new_prices.append(price)
  _add_prices(session, id, new_prices, ticket_types)
  _record_event_action(
    session, event, admin_user, AdminAction.EDITED, f"Edited event: {event.title}"
  )
  _commit(session)

  return {"message": "Event edited successfully"}


@router.patch("/events/{id}/gallery")
@limiter.limit("30/5 minutes")
def update_event_gallery(request: Request, response: Response, session: SessionDep, id: uuid.UUID, admin_user: AdminUser, gallery: EventGalleryIn):
  """Update photos independently of event dates, capacity, and ticket prices."""
  event = lock_event(session, id)
  if event is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

  event.gallery_images = gallery.gallery_images
  _record_event_action(session, event, admin_user, AdminAction.EDITED, f"Updated photo library: {event.title}")
  _commit(session)
  return {"message": "Photo library updated successfully", "id": id, "gallery_images": gallery.gallery_images}


@router.patch("/events/{id}/disable")
@router.post("/events/delete/{id}", deprecated=True)
@router.delete("/events/delete/{id}", deprecated=True)
def disable_event(session: SessionDep, id: uuid.UUID, admin_user: AdminUser):
  """Disable an event while preserving prices, tickets, payments, and audit history.

  Legacy delete URLs perform the same non-destructive operation. Repeated
  requests succeed without recording a second state transition.
  """
  event = lock_event(session, id)
  if event is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
  if event.is_active:
    event.is_active = False
    _record_event_action(session, event, admin_user, AdminAction.DISABLED, f"Disabled event: {event.title}")
  _commit(session)

  return {"message": "Event disabled successfully", "id": event.id, "is_active": False}


@router.post("/events/create/event-type", status_code=201)
def create_event_type(session: SessionDep, event_type_payload: EventTypeIn):
  """Create an event type"""
  session.add(EventType(name=event_type_payload.name))
  _commit(session)
  return {"message": "Event type created successfully"}


@router.post("/events/create/ticket-type", status_code=201)
def create_ticket_type(session: SessionDep, ticket_type_payload: TicketTypeIn):
  session.add(TicketType(**ticket_type_payload.model_dump()))
  _commit(session)
  return {"message": "Ticket type created successfully"}


@router.get("/users", response_model=list[AdminUserOut])
def get_users(
  session: SessionDep,
  id: uuid.UUID | None = None,
  username: str | None = Query(default=None, max_length=256),
  email: str | None = Query(default=None, max_length=256),
  date_created: datetime | None = None,
  is_admin: bool | None = None,
  is_disabled: bool | None = None,
  offset: int = Query(default=0, ge=0),
  limit: int = Query(default=100, ge=1, le=100),
):
  """Retrieve the users in the database."""
  query = select(User).order_by(User.date_created.desc(), User.id)
  for column, value in (
    (User.id, id),
    (User.username, username),
    (User.email, email),
    (User.is_admin, is_admin),
    (User.is_disabled, is_disabled),
  ):
    if value is not None:
      query = query.where(column == value)

  if date_created is not None:
    query = query.where(User.date_created == as_utc(date_created))
  return session.exec(query.offset(offset).limit(limit)).all()


@router.post("/users/disable-user/{id}")
def disable_user(session: SessionDep, id: uuid.UUID, admin_user: AdminUser):
  """Disable a user"""
  if id == admin_user.id:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="You cannot disable your own administrator account",
    )
  user = session.get(User, id)
  if user is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
  session.exec(
    update(User)
    .where(User.id == id, User.is_disabled.is_(False))
    .values(is_disabled=True, auth_version=User.auth_version + 1)
    .execution_options(synchronize_session=False)
  )
  _commit(session)
  return {"message": "User disabled successfully"}


@router.get("/tickets", response_model=list[Ticket])
def get_tickets(session: SessionDep, id: uuid.UUID | None = None, event_title: str | None = Query(default=None, max_length=256), username: str | None = Query(default=None, max_length=256), date_created: datetime | None = None, offset: int = Query(default=0, ge=0), limit: int = Query(default=100, ge=1, le=100)):
  """Get all tickets"""
  query = select(Ticket).order_by(Ticket.date_created.desc(), Ticket.id)
  if id is not None:
    query = query.where(Ticket.id == id)
  if event_title is not None:
    query = query.join(Event, Event.id == Ticket.event_id).where(Event.title == event_title)
  if username is not None:
    query = query.join(User, User.id == Ticket.user_id).where(User.username == username)
  if date_created is not None:
    query = query.where(Ticket.date_created == as_utc(date_created))

  return session.exec(query.offset(offset).limit(limit)).all()


@router.get("/tickets/{ticket_id}")
def preview_ticket(session: SessionDep, ticket_id: uuid.UUID, version: int | None = Query(default=None, ge=0), sig: str | None = Query(default=None, max_length=128)):
  """Get a particular ticket"""
  row = session.exec(
    select(Ticket, Event, Transaction)
    .select_from(Ticket)
    .join(Event, Event.id == Ticket.event_id)
    .join(Transaction, Transaction.id == Ticket.transaction_id)
    .where(Ticket.id == ticket_id)
  ).first()

  if row is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")

  ticket, event, transaction = row
  if version is not None and ticket.delivery_version != version:
    raise HTTPException(409, "This QR code was replaced. Ask the guest to open their latest ticket.")
  if version is not None:
    validate_ticket_qr(ticket.id, version, sig)
  return {
    "id": ticket.id,
    "event_id": event.id,
    "event_title": event.title,
    "event_start_date": as_utc(event.start_date),
    "event_end_date": as_utc(event.end_date),
    "location": event.location,
    "ticket_type": ticket.ticket_type,
    "delivery_version": ticket.delivery_version,
    "attendee_firstname": ticket.attendee_firstname,
    "attendee_lastname": ticket.attendee_lastname,
    "attendee_email": ticket.attendee_email,
    "already_used": bool(ticket.alread_used),
    "revoked": bool(ticket.revoked),
    "checked_in_at": as_utc(ticket.checked_in_at) if ticket.checked_in_at else None,
    "is_event_active": event.is_active,
    "is_payment_successful": transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL,
  }


@router.get("/transactions")
def get_transactions(session: SessionDep, created_at: datetime | None = None, completed_at: datetime | None = None, transaction_reference: str | None = Query(default=None, max_length=500), transaction_status: TransactionStatusEnum | None = None, email: str | None = Query(default=None, max_length=256), username: str | None = Query(default=None, max_length=256), offset: int = Query(default=0, ge=0), limit: int = Query(default=100, ge=1, le=100)):
  """Get all transactions"""
  query = (
    select(Transaction, User.username, Event.title)
    .outerjoin(User, User.id == Transaction.user_id)
    .join(Event, Event.id == Transaction.event_id)
    .order_by(Transaction.created_at.desc(), Transaction.id)
  )
  if transaction_status is not None:
    query = query.where(Transaction.transaction_status == transaction_status)
  if created_at is not None:
    query = query.where(Transaction.created_at >= as_utc(created_at))
  if completed_at is not None:
    query = query.where(Transaction.completed_at >= as_utc(completed_at))
  if transaction_reference and transaction_reference.strip():
    query = query.where(
      Transaction.transaction_reference.icontains(transaction_reference.strip(), autoescape=True)
    )
  if email and email.strip():
    query = query.where(Transaction.buyer_email.icontains(email.strip(), autoescape=True))
  if username is not None:
    query = query.where(User.username.icontains(username.strip(), autoescape=True))

  results = []
  for transaction, buyer_username, event_title in session.exec(
    query.offset(offset).limit(limit)
  ).all():
    results.append(
      {
        "id": transaction.id,
        "user_id": transaction.user_id,
        "event_id": transaction.event_id,
        "event_title": event_title,
        "username": buyer_username,
        "email": transaction.buyer_email,
        "buyer_firstname": transaction.buyer_firstname,
        "buyer_lastname": transaction.buyer_lastname,
        "ticket_type": transaction.ticket_type,
        "ticket_count": transaction.ticket_count,
        "unit_price": transaction.unit_price,
        "total_price": transaction.total_price,
        "transaction_reference": transaction.transaction_reference,
        "transaction_status": transaction.transaction_status,
        "created_at": as_utc(transaction.created_at),
        "completed_at": as_utc(transaction.completed_at) if transaction.completed_at else None,
        "reservation_expires_at": (
          as_utc(transaction.reservation_expires_at) if transaction.reservation_expires_at else None
        ),
        "review_reason": transaction.review_reason,
      }
    )
  return {"count": len(results), "transactions": results}


def _ticket_and_event(session: Session, ticket_id: uuid.UUID) -> tuple[Ticket, Event]:
  """Select a ticket alongside the event it belongs to."""
  row = session.exec(
    select(Ticket, Event).join(Event, Event.id == Ticket.event_id).where(Ticket.id == ticket_id)
  ).first()
  if row is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
  return row


def _change_ticket_state(session: Session, ticket: Ticket, admin: User, state: TicketStateEnum, reason: str | None = None, delivery_version: int | None = None) -> datetime:
  """Change the state of a ticket."""
  now = datetime.now(UTC)
  conditions = [Ticket.id == ticket.id, Ticket.alread_used.is_not(True), Ticket.checked_in_at.is_(None)]
  values = {}
  if state == TicketStateEnum.REVOKED:
    conditions.append(Ticket.revoked.is_not(True))
    values["revoked"] = True
  else:
    conditions.extend([
      Ticket.event_id.in_(select(Event.id).where(Event.is_active.is_(True), Event.end_date > now)),
      Ticket.transaction_id.in_(select(Transaction.id).where(Transaction.transaction_status == TransactionStatusEnum.SUCCESSFUL)),
    ])

    if state == TicketStateEnum.REISSUED:
      conditions.append(Ticket.revoked.is_(True))
      values["revoked"] = False
    else:
      conditions.append(Ticket.revoked.is_not(True))
      conditions.append(Ticket.delivery_version == (delivery_version if delivery_version is not None else ticket.delivery_version))
      values.update(alread_used=True, checked_in_at=now)

  result = session.exec(update(Ticket).where(*conditions).values(**values).execution_options(synchronize_session=False))
  if result.rowcount != 1:
    session.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="Ticket state changed or this action is no longer allowed",
    )
  session.add(
    TicketHistory(
      ticket_id=ticket.id,
      ticket_state=state,
      performed_by=admin.id,
      performed_at=now,
      reason=reason,
    )
  )
  return now


def _require_valid_event(ticket: Ticket, event: Event) -> None:
  """Validate ticket and event."""
  if ticket.alread_used or ticket.checked_in_at is not None:
    raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This ticket has already been used")
  if not event.is_active or as_utc(event.end_date) <= datetime.now(UTC):
    raise HTTPException(status_code=403, detail="This event is inactive or has ended")


@router.post("/verify-ticket/{ticket_id}")
def verify_ticket_admin(session: SessionDep, ticket_id: uuid.UUID, admin_user: AdminUser, version: int = Query(default=0, ge=0), sig: str | None = Query(default=None, max_length=128), manual: bool = False):
  ticket, event = _ticket_and_event(session, ticket_id)
  if ticket.delivery_version != version:
    raise HTTPException(409, "This QR code was replaced. Ask the guest to open their latest ticket.")
  if not manual:
    validate_ticket_qr(ticket.id, version, sig)
  _require_valid_event(ticket, event)
  if ticket.revoked:
    raise HTTPException(status_code=403, detail="This ticket has been revoked")
  checked_in_at = _change_ticket_state(session, ticket, admin_user, TicketStateEnum.USED, "Manual staff admission" if manual else None, delivery_version=version)
  _commit(session)
  return {"detail": "Ticket verified successfully", "checked_in_at": checked_in_at}


def _notify_ticket_state(session: Session, ticket: Ticket, event: Event, reissued: bool) -> None:
  if ticket.attendee_email:
    queue_email(
      session,
      to_email=ticket.attendee_email,
      subject="Ticket Reissued" if reissued else "Ticket Revoked",
      template_name="reissued_ticket.html" if reissued else "revoked_ticket.html",
      context={
        "firstname": ticket.attendee_firstname or "there",
        "event_name": event.title,
        "ticket_url": recipient_ticket_url(ticket, event),
        "delivery_version": ticket.delivery_version,
        "event_date": as_utc(event.start_date)
        .astimezone(ZoneInfo("Africa/Lagos"))
        .strftime(DATETIME_FORMAT),
      },
      ticket_id=str(ticket.id) if reissued else None,
    )


@router.post("/revoke-ticket")
def revoke_ticket_admin(session: SessionDep, rev_payload: RevokeXReissueTicketIn, admin_user: AdminUser):
  ticket, event = _ticket_and_event(session, rev_payload.ticket_id)
  if ticket.alread_used:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="Used tickets cannot be revoked"
    )
  if ticket.revoked:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="This ticket has already been revoked"
    )

  _change_ticket_state(session, ticket, admin_user, TicketStateEnum.REVOKED, rev_payload.reason)
  _notify_ticket_state(session, ticket, event, reissued=False)
  _commit(session)
  return {"detail": "Ticket revoked successfully"}


@router.post("/tickets/reissue-ticket")
def reissue_ticket(session: SessionDep, reissue_in: RevokeXReissueTicketIn, admin_user: AdminUser):
  ticket, event = _ticket_and_event(session, reissue_in.ticket_id)
  _require_valid_event(ticket, event)
  if not ticket.revoked:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT, detail="Only revoked tickets can be reissued"
    )

  _change_ticket_state(session, ticket, admin_user, TicketStateEnum.REISSUED, reissue_in.reason)
  _notify_ticket_state(session, ticket, event, reissued=True)
  _commit(session)
  return {"detail": "Ticket reissued successfully"}


@router.get("/general/contact-us")
def get_contactus_msg(session: SessionDep, name:str | None=None, email: str | None=None, phone: str | None=None, title: str| None=None, offset: int=0, limit: int=Query(ge=0, le=100)):
  """Get all the contact us message sent"""
  query = select(ContactUs)
  if email:
    query = query.where(ContactUs.email.ilike(f"%{email}%"))
  if phone:
    query = query.where(ContactUs.phone.ilike(f"%{phone}%"))
  if title:
    query = query.where(ContactUs.title.ilike(f"%{title}%"))
  if name:
    query = query.where(ContactUs.name.ilike(f"{name}"))
  
  result = session.exec(query.offset(offset).limit(limit))
  return result 
  