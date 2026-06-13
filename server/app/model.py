from typing import List, Optional

from sqlmodel import Relationship, SQLModel, Field, UniqueConstraint
from pydantic import EmailStr
import uuid

from enum import IntEnum

from datetime import datetime, timezone

# tickets

class Ticket(SQLModel, table=True):
    id: uuid.UUID = Field(
        default_factory=uuid.uuid4, 
        primary_key=True
    )

    event_id: uuid.UUID = Field(
        foreign_key="event.id", 
        index=True
    )

    transaction_id: uuid.UUID = Field(
        foreign_key="transaction.id",
        index=True
    )

    ticket_type_id: uuid.UUID = Field(
        foreign_key="tickettype.id",
        index=True
    )

    ticket_type: str = Field(max_length=400)

    user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)

    attendee_firstname: str | None = None
    attendee_lastname: str | None = None
    attendee_email: EmailStr | None = None

    date_created: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    alread_used: bool | None = Field(default=False)
    revoked: bool | None = Field(default=False)
    
    checked_in_at: datetime | None = Field(default=None)


class TicketScan(SQLModel, table=True):
    id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
    ticket_id: uuid.UUID = Field(foreign_key="ticket.id", unique=True, index=True)
    scanned_at: datetime | None = Field(default_factory=lambda : datetime.now(timezone.utc))
    scanned_by: uuid.UUID = Field(foreign_key='user.id')


class RevokedTickets(SQLModel, table=True):
    id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
    ticket_id: uuid.UUID = Field(foreign_key="ticket.id", index=True)
    revoked_at: datetime | None = Field(default_factory=lambda : datetime.now(timezone.utc))
    revoked_by: uuid.UUID = Field(foreign_key="user.id", index=True)
    reason: str | None = Field(default=None, max_length=256)

    __table_args__ = (
        UniqueConstraint(
            "ticket_id",
            "revoked_at",
            "revoked_by",
            name="revoked ticket constraint"
        )
    )

class ReIssuedTicket(SQLModel, table=True):
    id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
    ticket_id: uuid.UUID = Field(foreign_key="ticket.id", index=True)
    revoked_at: datetime
    revoked_by: uuid.UUID = Field(foreign_key="user.id", index=True)
    reissued_at: datetime | None = Field(default_factory=lambda : datetime.now(timezone.utc))
    reissued_by: uuid.UUID = Field(foreign_key="user.id")
    reason: str | None = Field(default=None, max_length=256)

    __table_args__ = (
        UniqueConstraint(
            "ticket_id",
            "reissued_at",
            "reissued_by",
            name="unique reissued ticket at"
        )
    )

class RevokeXReissueTicketIn(SQLModel):
    ticket_id: uuid.UUID
    reason: str | None = Field(max_length=256)

class TicketStateEnum(IntEnum):
    ISSUED = 1
    REVOKED = 2
    REISSUED = 3
    USED = 4

class TicketHistory(SQLModel, table=True):
    id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
    ticket_id: uuid.UUID = Field(foreign_key="ticket.id", index=True)
    ticket_state: int = Field(default=TicketStateEnum.ISSUED)
    performed_by: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
    performed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    reason: str | None = Field(default=None, max_length=256)


class TicketPrice(SQLModel, table=True):
    id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
    event_id: uuid.UUID =  Field(foreign_key="event.id", index=True)
    ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id", index=True)
    ticket_type_name: str
    price: int = Field(gt=0)
    date_created: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    event: Optional["Event"] = Relationship(back_populates="prices")
    ticket_type: Optional["TicketType"] = Relationship()

    __table_args__ = (
        UniqueConstraint(
            "event_id",
            "ticket_type_id",
            name="unique ticket price constraint"
        ),
    )

class TicketPriceOut(SQLModel):
    ticket_type_id: uuid.UUID
    ticket_type_name: str
    price: int

class TicketType(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=256, index=True, unique=True)
    title: str = Field(max_length=256, index=True, unique=True)

class TicketPriceIn(SQLModel):
    ticket_type_id: uuid.UUID
    price: int

class BuyEventTicketIn(SQLModel):
    event_id: uuid.UUID
    firstname: str
    lastname: str
    email: EmailStr | List[EmailStr]
    count: int
    type: str

class TicketTypeIn(SQLModel):
    name: str
    title: str

# events

class EventType(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(max_length=20, index=True, unique=True)

class Event(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)

    event_type: uuid.UUID = Field(foreign_key="eventtype.id")
    image_path: str  = Field(max_length=500)
    title: str = Field(max_length=256, index=True)
    description: str = Field(max_length=2000)
    location: str = Field(max_length=256)

    start_date: datetime 
    end_date: datetime
    ticket_count: int = Field(gt=0)

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    is_featured_event: bool = False
    is_active: bool = False
    prices: List['TicketPrice'] = Relationship(back_populates='event')

    __table_args__ = (
        UniqueConstraint(
            "title",
            "location",
            "start_date",
            name="unique_event_constraint"
        ),
    )

class EventInPayload(SQLModel):
    event_type: str
    image_path: str
    title: str
    description: str
    location: str

    start_date: datetime
    end_date: datetime

    ticket_count: int

    is_active: bool
    is_featured_event: bool
    prices: List[TicketPriceIn]

class EventResponse(SQLModel):
    id: uuid.UUID

    event_type: str
    image_path: str
    title: str
    description: str
    location: str
    start_date: datetime 
    end_date: datetime
    is_featured_event: bool

    prices: List['TicketPriceOut']

class EventResponseAdmin(SQLModel):
    id: uuid.UUID 

    event_type: str
    image_path: str
    title: str 
    description: str 
    location: str 

    start_date: datetime 
    end_date: datetime

    created_at: datetime 

    is_featured_event: bool
    is_active: bool
    prices: List['TicketPrice']

class EventTypeIn(SQLModel):
    name: str

# transaction

class TransactionStatusEnum(IntEnum):
    ONGOING = 1
    FAILED = 2
    SUCCESSFUL = 3
    REFUNDED = 4

class Transaction(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
    event_id: uuid.UUID = Field(foreign_key="event.id", index=True)

    buyer_firstname: str
    buyer_lastname: str
    buyer_email: EmailStr

    ticket_type_id: uuid.UUID = Field(foreign_key='tickettype.id', index=True)
    ticket_type: str

    unit_price: int = Field(gt=0)
    total_price: int = Field(gt=0)
    ticket_count: int = Field(gt=0)
    
    transaction_reference: str = Field(unique=True, max_length=500,index=True)
    transaction_status: int = Field(default=TransactionStatusEnum.ONGOING)

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    completed_at: datetime | None = None

# user

class User(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    firstname: str
    lastname: str
    username: str = Field(unique=True, index=True)
    email: EmailStr = Field(max_length=256, index=True, unique=True)
    image_path: str | None = None
    hashed_password: str
    password_setup_token: str | None = Field(default=None)
    password_setup_token_expires_at: datetime | None = Field(default=None, gt=0)
    password_is_set: bool = False
    is_admin: bool = False
    is_disabled: bool = False
    date_created: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserIn(SQLModel):
    firstname: str
    lastname: str
    email: EmailStr
    password: str = Field(
        min_length=12, 
        max_length=30, 
        regex=r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$"
    )

class UserOut(SQLModel):
    firstname: str
    lastname: str
    username: str
    email: EmailStr
    image_path: str | None


# auth

class Token(SQLModel):
    access_token: str
    token_type: str = 'bearer'

class TokenPayLoad(SQLModel):
    sub: str | None = None

class SetPasswordIn(SQLModel):
    token: str
    password: str

# paystack

class PaystackMetadataIn(SQLModel):
    event_id: uuid.UUID
    ticket_type_id: uuid.UUID
    ticket_type: str
    ticket_count: int
    total_price: int
    user_id: uuid.UUID


# email services

# class EmailMessageStatusEnum(IntEnum):
#     QUEUED=1
#     FAILED=2
#     SUCCESS=3

# class EmailMessage(SQLModel, table=True):
#     id: uuid.UUID | None = Field(default_factory=uuid.uuid4, primary_key=True)
#     recepient: str = Field(max_length=500)
#     subject: str = Field(max_length=500)
#     status: EmailMessageStatusEnum = Field(default=EmailMessageStatusEnum.QUEUED)
#     retries: int | None = Field(default=0)
#     provider_response: str | None
#     created_at: datetime = Field(lambda x : datetime.now(timezone.utc))
#     sent_at: datetime | None = Field(default=None)
