"""Persistence models and independently validated API inputs."""

import uuid
from datetime import UTC, datetime
from enum import IntEnum
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, EmailStr, HttpUrl, TypeAdapter, field_validator, model_validator
from pydantic import Field as PField
from sqlalchemy import JSON, Column, DateTime, Integer, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, Relationship, SQLModel


def utc_now() -> datetime:
  return datetime.now(UTC)


def validate_password(password: str) -> str:
  if len(password) < 12 or len(password.encode("utf-8")) > 72 or not password.strip():
    raise ValueError("Use at least 12 characters and no more than 72 UTF-8 bytes")
  return password


def clean_name(value: str) -> str:
  value = value.strip()
  if not value:
    raise ValueError("This field cannot be blank")
  return value


def validate_image_url(value: str) -> str:
  value = str(TypeAdapter(HttpUrl).validate_python(value))
  if len(value) > 500:
    raise ValueError("Image URLs must be no longer than 500 characters")
  return value


def validate_gallery_images(values: list[str]) -> list[str]:
  urls = [validate_image_url(value) for value in values]
  if len(urls) != len(set(urls)):
    raise ValueError("Gallery photos must be unique")
  return urls


class TicketStateEnum(IntEnum):
  ISSUED = 1
  REVOKED = 2
  REISSUED = 3
  USED = 4


class TransactionStatusEnum(IntEnum):
  ONGOING = 1
  FAILED = 2
  SUCCESSFUL = 3
  REFUNDED = 4
  REVIEW_REQUIRED = 5


class User(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  firstname: str
  lastname: str
  username: str = Field(unique=True, index=True)
  email: str = Field(max_length=256, index=True, unique=True)
  image_path: str | None = None
  hashed_password: str
  password_setup_token: str | None = Field(default=None)
  password_setup_token_expires_at: datetime | None = Field(
    default=None, sa_type=DateTime(timezone=True)
  )
  password_is_set: bool = False
  is_admin: bool = False
  is_disabled: bool = False
  auth_version: int = Field(default=0, sa_column_kwargs={"server_default": "0"})
  date_created: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))


class EventType(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  name: str = Field(max_length=20, index=True, unique=True)


class TicketType(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  name: str = Field(max_length=256, index=True, unique=True)
  title: str = Field(max_length=256, index=True, unique=True)


class Event(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  event_type: uuid.UUID = Field(foreign_key="eventtype.id")
  image_path: str = Field(max_length=500)
  gallery_images: list[str] = Field(
    default_factory=list, sa_column=Column(JSONB, nullable=False, server_default="[]")
  )
  title: str = Field(max_length=256, index=True)
  description: str = Field(max_length=2000)
  location: str = Field(max_length=256)
  start_date: datetime = Field(sa_type=DateTime(timezone=True))
  end_date: datetime = Field(sa_type=DateTime(timezone=True))
  ticket_count: int
  is_full: bool = Field(default=False, sa_column_kwargs={"server_default": "false"})
  created_by: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
  created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  is_featured_event: bool = False
  is_active: bool = False
  prices: list["TicketPrice"] = Relationship(
    back_populates="event"
  )  # one to many relationship with ticket price.
  __table_args__ = (
    UniqueConstraint("title", "location", "start_date", name="unique_event_constraint"),
  )


class AdminAction(IntEnum):
  CREATED = 0
  EDITED = 1
  DISABLED = 2


class EventRecord(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  performed_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  performed_by: uuid.UUID = Field(foreign_key="user.id", index=True)
  action_type: AdminAction = Field(sa_type=Integer)
  event_id: uuid.UUID = Field(foreign_key="event.id")
  description: str = Field(max_length=256)


class TicketPrice(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  event_id: uuid.UUID = Field(foreign_key="event.id", index=True)
  ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id", index=True)
  ticket_type_name: str
  price: int
  date_created: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  event: Event | None = Relationship(back_populates="prices")
  ticket_type: TicketType | None = Relationship()
  __table_args__ = (
    UniqueConstraint("event_id", "ticket_type_id", name="unique_ticket_price_constraint"),
  )


class Transaction(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
  event_id: uuid.UUID = Field(foreign_key="event.id", index=True)
  buyer_firstname: str
  buyer_lastname: str
  buyer_email: str
  ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id", index=True)
  ticket_type: str
  unit_price: int
  total_price: int
  ticket_count: int
  transaction_reference: str = Field(unique=True, max_length=500, index=True)
  transaction_status: int = Field(default=TransactionStatusEnum.ONGOING)
  created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  completed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
  reservation_expires_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
  verification_token_hash: str | None = None
  review_reason: str | None = None
  attendee_data: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=True))


class Ticket(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  event_id: uuid.UUID = Field(foreign_key="event.id", index=True)
  transaction_id: uuid.UUID = Field(foreign_key="transaction.id", index=True)
  ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id", index=True)
  ticket_type: str = Field(max_length=400)
  user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
  attendee_firstname: str | None = None
  attendee_lastname: str | None = None
  attendee_email: str | None = None
  recipient_user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
  delivery_version: int = Field(default=0, sa_column_kwargs={"server_default": "0"})
  date_created: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  # Retain the legacy name so stored tickets and existing clients stay compatible.
  alread_used: bool = Field(default=False)
  revoked: bool = Field(default=False)
  checked_in_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
  sequence_number: int = Field(default=1, sa_column_kwargs={"server_default": "1"})
  __table_args__ = (
    UniqueConstraint("transaction_id", "sequence_number", name="unique_transaction_ticket"),
  )


class TicketHistory(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  ticket_id: uuid.UUID = Field(foreign_key="ticket.id", index=True)
  ticket_state: int = Field(default=TicketStateEnum.ISSUED)
  performed_by: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
  performed_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  reason: str | None = Field(default=None, max_length=256)


class NotificationOutbox(SQLModel, table=True):
  id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
  to_email: str
  subject: str
  template_name: str
  context: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=False))
  ticket_id: str | None = None
  created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
  available_at: datetime = Field(
    default_factory=utc_now, index=True, sa_type=DateTime(timezone=True)
  )
  sent_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
  claimed_at: datetime | None = Field(default=None, index=True, sa_type=DateTime(timezone=True))
  claim_token: uuid.UUID | None = None
  failed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
  provider_message_id: str | None = Field(default=None, max_length=256)
  attempts: int = 0
  last_error: str | None = None


class UserIn(SQLModel):
  firstname: str = Field(min_length=1, max_length=100)
  lastname: str = Field(min_length=1, max_length=100)
  email: EmailStr
  password: str = Field(min_length=12, max_length=72)
  _names = field_validator("firstname", "lastname")(clean_name)
  _password = field_validator("password")(validate_password)

  @field_validator("email")
  @classmethod
  def normalize_email(cls, value: str) -> str:
    return value.lower()


class UserOut(SQLModel):
  id: uuid.UUID
  firstname: str
  lastname: str
  username: str
  email: str
  image_path: str | None
  is_admin: bool = False


class UserStats(BaseModel):
  total_spent: int = Field(ge=0)
  events_attended: int = Field(ge=0)
  tickets_count: int = Field(ge=0)
  upcoming_events: int = Field(ge=0)


class TicketView(BaseModel):
  ticket_id: uuid.UUID
  transaction_id: uuid.UUID
  sequence_number: int
  event_id: uuid.UUID
  event_title: str
  event_image: str
  location: str
  ticket_type: str
  ticket_count: int = 1
  total_price: int | None
  date_created: datetime
  start_date: datetime
  end_date: datetime
  status: Literal["issued", "used", "revoked", "expired", "unavailable"]
  already_used: bool
  revoked: bool
  checked_in_at: datetime | None
  attendee_firstname: str | None
  attendee_lastname: str | None
  attendee_email: str | None
  transaction_reference: str | None
  recipient_claimed: bool = False
  can_assign: bool = False
  qr_url: str


class TicketPage(BaseModel):
  count: int
  offset: int
  limit: int
  tickets: list[TicketView]


class OrderSummary(BaseModel):
  id: uuid.UUID
  event_id: uuid.UUID
  event_title: str
  event_image: str
  location: str
  start_date: datetime
  end_date: datetime
  ticket_type: str
  ticket_count: int
  available_count: int
  used_count: int
  revoked_count: int
  assigned_count: int
  claimed_count: int
  total_price: int | None
  transaction_reference: str | None
  date_created: datetime
  is_buyer: bool


class OrderDetail(OrderSummary):
  tickets: list[TicketView]


class OrderPage(BaseModel):
  count: int
  offset: int
  limit: int
  orders: list[OrderSummary]


class AttendeeIn(SQLModel):
  model_config = {"extra": "forbid"}
  email: EmailStr | None = None
  firstname: str | None = Field(default=None, max_length=100)
  lastname: str | None = Field(default=None, max_length=100)

  @field_validator("email", "firstname", "lastname", mode="before")
  @classmethod
  def trim_optional(cls, value):
    return value.strip() or None if isinstance(value, str) else value

  @field_validator("email")
  @classmethod
  def lowercase_email(cls, value):
    return value.lower() if value else None


class TicketClaimIn(BaseModel):
  token: str = Field(min_length=32, max_length=2048)


class TransactionView(BaseModel):
  transaction_id: uuid.UUID
  event_id: uuid.UUID
  event_title: str
  ticket_type: str
  ticket_count: int
  unit_price: int
  total_price: int
  transaction_reference: str
  transaction_status: int
  created_at: datetime
  completed_at: datetime | None


class TransactionPage(BaseModel):
  count: int
  offset: int
  limit: int
  transactions: list[TransactionView]


class AdminUserOut(UserOut):
  is_admin: bool
  is_disabled: bool
  date_created: datetime


class Token(SQLModel):
  access_token: str
  token_type: str = "bearer"


class TokenPayLoad(SQLModel):
  sub: str
  ver: int
  typ: str = "access"


class PasswordResetIn(SQLModel):
  email: EmailStr


class SetPasswordIn(SQLModel):
  token: str = Field(min_length=32, max_length=512)
  password: str = Field(min_length=12, max_length=72)
  _password = field_validator("password")(validate_password)


class TicketPriceIn(SQLModel):
  ticket_type_id: uuid.UUID
  price: int = Field(gt=0, le=100_000_000)


class TicketPriceOut(SQLModel):
  ticket_type_id: uuid.UUID
  ticket_type_name: str
  price: int


class EventGalleryIn(SQLModel):
  model_config = {"extra": "forbid"}
  gallery_images: list[Annotated[str, Field(min_length=1, max_length=500)]] = Field(max_length=12)
  _gallery = field_validator("gallery_images")(validate_gallery_images)


class EventInPayload(SQLModel):
  event_type: str = Field(min_length=1, max_length=20)
  image_path: str = Field(min_length=1, max_length=500)
  gallery_images: list[Annotated[str, Field(min_length=1, max_length=500)]] = Field(
    default_factory=list, max_length=12
  )
  title: str = Field(min_length=1, max_length=256)
  description: str = Field(min_length=1, max_length=2000)
  location: str = Field(min_length=1, max_length=256)
  start_date: AwareDatetime
  end_date: AwareDatetime
  ticket_count: int = Field(gt=0, le=1_000_000)
  is_active: bool = False
  is_featured_event: bool = False
  prices: list[TicketPriceIn] = Field(min_length=1, max_length=50)
  _text = field_validator("event_type", "title", "description", "location")(clean_name)
  _image = field_validator("image_path")(validate_image_url)
  _gallery = field_validator("gallery_images")(validate_gallery_images)

  @model_validator(mode="after")
  def validate_event(self):
    self.start_date = self.start_date.astimezone(UTC)
    self.end_date = self.end_date.astimezone(UTC)
    if self.start_date >= self.end_date:
      raise ValueError("start_date must be before end_date")
    ids = [price.ticket_type_id for price in self.prices]
    if len(ids) != len(set(ids)):
      raise ValueError("Each ticket type may have only one price")
    return self


class EventResponse(SQLModel):
  id: uuid.UUID
  event_type: str
  image_path: str
  gallery_images: list[str] = Field(default_factory=list)
  title: str
  description: str
  location: str
  start_date: datetime
  end_date: datetime
  is_featured_event: bool
  prices: list[TicketPriceOut]


class EventResponseAdmin(EventResponse):
  created_at: datetime
  is_active: bool
  ticket_count: int


class EventOption(BaseModel):
  id: uuid.UUID
  title: str


class EventOptionsPage(BaseModel):
  events: list[EventOption]
  offset: int
  limit: int
  has_more: bool


class EventTypeIn(SQLModel):
  name: str = Field(min_length=1, max_length=20)
  _name = field_validator("name")(clean_name)


class TicketTypeIn(SQLModel):
  name: str = Field(min_length=1, max_length=256)
  title: str = Field(min_length=1, max_length=256)
  _names = field_validator("name", "title")(clean_name)


class BuyEventTicketIn(SQLModel):
  event_id: uuid.UUID
  firstname: str = Field(min_length=1, max_length=100)
  lastname: str = Field(min_length=1, max_length=100)
  email: EmailStr | list[EmailStr]
  count: int = Field(ge=1, le=20)
  delivery_mode: Literal["buyer", "individual"] = "buyer"
  attendees: list[AttendeeIn] | None = Field(default=None, max_length=20)
  type: str = Field(min_length=1, max_length=256)
  _text = field_validator("firstname", "lastname", "type")(clean_name)

  @model_validator(mode="after")
  def validate_attendees(self):
    if self.attendees is not None and len(self.attendees) != self.count:
      raise ValueError("Provide one attendee entry per ticket, leaving unknown emails blank")
    if isinstance(self.email, list):
      if len(self.email) != self.count:
        raise ValueError("Provide one attendee email per ticket")
      self.email = [email.lower() for email in self.email]
    else:
      self.email = self.email.lower()
    return self


class RevokeXReissueTicketIn(SQLModel):
  ticket_id: uuid.UUID
  reason: str | None = Field(default=None, max_length=256)


# Operations

TicketStatus = Literal["issued", "used", "revoked", "expired", "unavailable"]
NotificationState = Literal["pending", "failed", "sent"]


class ActivityView(BaseModel):
  id: uuid.UUID
  event_id: uuid.UUID
  event_title: str
  action: str
  description: str
  performed_at: datetime
  actor_name: str | None


class ActivityPage(BaseModel):
  total: int
  offset: int
  limit: int
  activity: list[ActivityView]


class RecentTransaction(BaseModel):
  id: uuid.UUID
  event_title: str
  buyer_email: str
  total_price: int
  ticket_count: int
  status: int
  created_at: datetime


class UpcomingEvent(BaseModel):
  id: uuid.UUID
  title: str
  start_date: datetime
  end_date: datetime
  location: str
  is_active: bool
  ticket_count: int
  sold_tickets: int
  checked_in_tickets: int


class Overview(BaseModel):
  currency: Literal["NGN"] = "NGN"
  revenue: int
  successful_orders: int
  total_events: int
  active_events: int
  upcoming_events: int
  total_users: int
  active_users: int
  total_tickets: int
  checked_in_tickets: int
  pending_notifications: int
  failed_notifications: int
  review_required_orders: int
  recent_transactions: list[RecentTransaction]
  upcoming: list[UpcomingEvent]
  activity: list[ActivityView]


class OperationalTicket(BaseModel):
  id: uuid.UUID
  event_id: uuid.UUID
  event_title: str
  event_start_date: datetime
  attendee_name: str
  attendee_email: str | None
  ticket_type: str
  transaction_reference: str
  status: TicketStatus
  payment_successful: bool
  checked_in_at: datetime | None


class OperationalTicketPage(BaseModel):
  total: int
  offset: int
  limit: int
  tickets: list[OperationalTicket]


class NotificationView(BaseModel):
  id: uuid.UUID
  to_email: str
  subject: str
  template_name: str
  created_at: datetime
  available_at: datetime
  sent_at: datetime | None
  attempts: int
  state: NotificationState


class NotificationPage(BaseModel):
  total: int
  offset: int
  limit: int
  notifications: list[NotificationView]


class ContactUsIn(SQLModel):
  name: str 
  phone: str 
  email: EmailStr
  title: str 
  brief: str 


class ContactUs(ContactUsIn, table=True):
  id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
  name: str = Field(max_length=128)
  phone: str = Field(index=True, regex=r"^(?:(?:\+234|0)[7-9][01]\d{8})$", max_length=14)
  email: EmailStr = Field(index=True, max_length=256)
  title: str = Field(index=True, max_length=128)
  __table_args__ = (
    UniqueConstraint("email", "title", name="unique_contact_msg"),
  )