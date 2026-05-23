from typing import List, Optional

from sqlmodel import Relationship, SQLModel, Field, UniqueConstraint
from pydantic import EmailStr
import uuid

from datetime import datetime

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

class BuyEventTicketIn(SQLModel):
    event_id: uuid.UUID
    firstname: str
    lastname: str
    email: EmailStr
    count: int
    type: str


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

    prices: List['TicketPriceOut']

class TransactionStatus(SQLModel, table=True):
    id: int = Field(primary_key=True)
    name: str = Field(max_length=20, index=True, unique=True, primary_key=True)

class Transaction(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(default_factory=uuid.uuid4, foreign_key="user.id")
    event_id: uuid.UUID = Field(default_factory=uuid.uuid4, foreign_key="event.id")
    ticket_id: uuid.UUID = Field(default_factory=uuid.uuid4, foreign_key="ticket.id")
    transaction_reference: str = Field(unique=True, max_length=500)
    transaction_status: str # we can then agree on 3 transaction status for my end, successful, failed, ongoing
    created_at: datetime = Field(default_factory=datetime.now)
    completed_at: datetime | None = None
    is_pending: bool = True

class Ticket(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    event_id: uuid.UUID = Field(foreign_key="event.id")
    ticket_type_id: uuid.UUID = Field(foreign_key="tickettype.id")
    ticket_type: str = Field(max_length=400)
    user_id: uuid.UUID = Field(foreign_key="user.id")
    ticket_count: int = Field(gt=0)
    total_price: int
    date_created: datetime = Field(default_factory=datetime.now)
    is_paid: bool | None = False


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

class UserIn(SQLModel, table=True):
    firstname: str
    lastname: str
    username: str = Field(unique=True, index=True)
    email: EmailStr = Field(max_length=256, index=True, unique=True)
    image_path: str | None = None
    password: str

class UserOut(SQLModel):
    firstname: str
    lastname: str
    username: str
    email: EmailStr
    image_path: str | None = None

class Token(SQLModel):
    access_token: str
    token_type: str = 'bearer'

class TokenPayLoad(SQLModel):
    sub: str | None = None



