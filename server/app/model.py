from typing import List, Optional

from sqlmodel import Relationship, SQLModel, Field, UniqueConstraint
from pydantic import EmailStr
import uuid

from enum import IntEnum

from datetime import datetime

# tickets

class Ticket(SQLModel, table=True):
    id: uuid.UUID = Field(
        default_factory=uuid.uuid4, 
        primary_key=True
    )

    event_id: uuid.UUID = Field(
        foreign_key="event.id"
    )

    ticket_type_id: uuid.UUID = Field(
        foreign_key="tickettype.id"
    )

    ticket_type: str = Field(
        max_length=400
    )
    
    user_id: uuid.UUID = Field(
        foreign_key="user.id"
    )

    ticket_count: int = Field(
        gt=0
    )

    total_price: int

    date_created: datetime = Field(default_factory=datetime.now)

    __table_args__ = (
        UniqueConstraint(
            "event_id",
            "ticket_type_id",
            "user_id",
            "ticket_count",
            name="unique_ticket_constraint"
        ),
    )

class TicketPrice(SQLModel, table=True):
    event_id: uuid.UUID =  Field(foreign_key="event.id", primary_key=True)
    ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id", primary_key=True)
    ticket_type_name: str
    price: int
    date_created: datetime = Field(default_factory=datetime.now)

    event: Optional["Event"] = Relationship(back_populates="prices")
    ticket_type: Optional["TicketType"] = Relationship()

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
    email: EmailStr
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
    image_path: str | None = Field(max_length=500)
    title: str = Field(max_length=256, index=True)
    description: str = Field(max_length=2000)
    location: str = Field(max_length=256)

    start_date: datetime 
    end_date: datetime

    created_at: datetime = Field(default_factory=datetime.now)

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

    prices: List['TicketPriceOut'] | None

class EventTypeIn(SQLModel):
    name: str

# transaction

class TransactionStatusEnum(IntEnum):
    ONGOING = 1
    FAILED = 2
    SUCCESSFUL = 3

class Transaction(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id")
    event_id: uuid.UUID = Field(foreign_key="event.id")
    ticket_id: uuid.UUID | None = Field(default=None, foreign_key="ticket.id")
    transaction_reference: str = Field(unique=True, max_length=500,index=True)
    transaction_status: int = Field(default=TransactionStatusEnum.ONGOING)
    created_at: datetime = Field(default_factory=datetime.now)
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
    is_admin: bool = False
    is_disabled: bool = False
    date_created: datetime = Field(default_factory=datetime.now)

class UserIn(SQLModel):
    firstname: str
    lastname: str
    username: str 
    email: EmailStr
    image_path: str | None
    password: str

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


# paystack

class PaystackMetadataIn(SQLModel):
    event_id: uuid.UUID
    ticket_type_id: uuid.UUID
    ticket_type: str
    ticket_count: int
    total_price: int
    user_id: uuid.UUID