"""Small shared formatting helpers without network or environment side effects."""

import secrets
from datetime import datetime

from app.core.datetime import as_utc


def generate_username() -> str:
  return f"sunsowt_{secrets.token_hex(8)}"


def generate_ticket_context(
  event_img: str,
  event_title: str,
  event_description: str,
  event_date: datetime,
  event_time: datetime,
  event_location: str,
  firstname: str | None,
  lastname: str | None,
  ticket_class: str,
  purchase_date: datetime | None,
):
  from zoneinfo import ZoneInfo

  lagos = ZoneInfo("Africa/Lagos")
  return {
    "event_image": event_img,
    "event_title": event_title,
    "event_description": event_description,
    "event_date": as_utc(event_date).astimezone(lagos).strftime("%d %B %Y"),
    "event_time": as_utc(event_time).astimezone(lagos).strftime("%H:%M WAT"),
    "event_location": event_location,
    "firstname": firstname or "Guest",
    "lastname": lastname or "",
    "ticket_class": ticket_class,
    "purchase_date": as_utc(purchase_date).astimezone(lagos).strftime("%d/%m/%Y")
    if purchase_date
    else "",
  }
