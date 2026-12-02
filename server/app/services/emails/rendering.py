"""Render the application's own templates without trusting HTML in user data."""

import re
from dataclasses import dataclass
from datetime import UTC, datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID

from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape

from app.core.config import settings
from app.services.tickets import ticket_qr_image

TEMPLATES = frozenset(
  {
    "account_creation.html",
    "login.html",
    "password_reset.html",
    "password_reset_successful.html",
    "password_setup.html",
    "password_setup_successful.html",
    "ticket_purchase.html",
    "order_confirmation.html",
    "reissued_ticket.html",
    "revoked_ticket.html",
  }
)
_environment = Environment(
  loader=FileSystemLoader(Path(__file__).parent / "templates"),
  autoescape=select_autoescape(["html"]),
  undefined=StrictUndefined,
)


@dataclass(frozen=True)
class RenderedEmail:
  html: str
  text: str
  qr_attachment: tuple[str, bytes, str] | None = None


class _PlainText(HTMLParser):
  def __init__(self):
    super().__init__()
    self.parts: list[str] = []
    self.links: list[str] = []
    self.hidden_tag: str | None = None

  def handle_starttag(self, tag, attrs):
    if self.hidden_tag:
      return
    attributes = dict(attrs)
    if tag in {"head", "style", "script"} or attributes.get("aria-hidden") == "true":
      self.hidden_tag = tag
    elif tag in {"p", "br", "tr", "h1", "h2", "h3", "div"}:
      self.parts.append("\n")
    elif tag == "a":
      url = attributes.get("href", "")
      if url.startswith(("https://", "http://")) and url not in self.links:
        self.links.append(url)

  def handle_endtag(self, tag):
    if self.hidden_tag:
      if tag == self.hidden_tag:
        self.hidden_tag = None
    elif tag == "td":
      self.parts.append(" ")
    elif tag in {"p", "tr", "h1", "h2", "h3", "div"}:
      self.parts.append("\n")

  def handle_data(self, data):
    if not self.hidden_tag and data.strip():
      self.parts.append(data)


def render_email(template_name: str, context: dict, ticket_id: str | None = None) -> RenderedEmail:
  if template_name not in TEMPLATES:
    raise ValueError("Unsupported notification template")
  frontend = settings.FRONTEND_HOST.rstrip("/")
  # Older outbox records and ticket producers use both naming conventions.
  values = {
    "current_year": datetime.now(UTC).year,
    "device": "Unknown device",
    "date": "",
    "request_date": context.get("date", ""),
    "reset_time": "",
    "reset_expire_hours": settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS,
    "setup_time": "",
    "login_url": f"{frontend}/auth/login",
    "secure_account_url": f"{frontend}/auth/reset-password",
    "ticket_count": 1,
    "order_reference": "",
    "total_price": "",
    "manage_url": "",
    "held_tickets": [],
    **context,
  }
  values["firstname"] = context.get("firstname") or context.get("first_name") or "Guest"
  values["lastname"] = context.get("lastname") or context.get("last_name") or ""
  values["first_name"] = values["firstname"]
  values["last_name"] = values["lastname"]
  attachment = None
  if ticket_id:
    # Ticket IDs are entry credentials: generate locally, attach privately.
    identifier = str(UUID(ticket_id))
    delivery_version = context.get("delivery_version", 0)
    if type(delivery_version) is not int or delivery_version < 0:
      raise ValueError("Invalid ticket delivery revision")
    filename = f"sunsowt-ticket-{identifier}.png"
    attachment = (filename, ticket_qr_image(UUID(identifier), delivery_version=delivery_version), "image/png")
    values["qr_code_url"] = f"cid:{filename}"
    values.setdefault("ticket_url", f"{frontend}/tickets/{identifier}")
  for key, value in values.items():
    if key.endswith(("_url", "_link")) and value:
      parsed = urlsplit(str(value))
      if key == "qr_code_url" and str(value).startswith("cid:sunsowt-ticket-"):
        continue
      if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Invalid notification link")
  for ticket in values.get("held_tickets", []):
    parsed = urlsplit(str(ticket["ticket_url"]))
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
      raise ValueError("Invalid notification link")
  html = _environment.get_template(template_name).render(values)
  parser = _PlainText()
  parser.feed(html)
  text = re.sub(r"[ \t]+", " ", "".join(parser.parts))
  text = re.sub(r"\n\s*\n+", "\n\n", text).strip()
  # Include only links actually used by this message, including security alerts.
  links = [url for url in parser.links if url not in text]
  if links:
    text += "\n\n" + "\n".join(links)
  return RenderedEmail(html, text, attachment)
