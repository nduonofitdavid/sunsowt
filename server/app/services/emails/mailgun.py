"""Small Mailgun adapter; never persist provider responses containing private data."""

from email.utils import formataddr

import httpx
from pydantic import EmailStr, SecretStr, TypeAdapter, ValidationError

from app.core.config import settings
from app.services.emails.rendering import RenderedEmail

_email = TypeAdapter(EmailStr)


class DeliveryError(Exception):
  def __init__(self, message: str, *, retryable: bool):
    super().__init__(message)
    self.retryable = retryable


def send_message(
  *,
  message_id: str,
  to_email: str,
  subject: str,
  rendered: RenderedEmail,
  client: httpx.Client,
) -> str:
  try:
    recipient = str(_email.validate_python(to_email))
  except ValidationError:
    raise DeliveryError("Notification recipient address is invalid", retryable=False) from None
  domain = settings.MAILGUN_SANDBOX_DOMAIN
  base = settings.MAILGUN_BASE_URL.rstrip("/")
  if base.endswith(f"/v3/{domain}"):
    endpoint = f"{base}/messages"
  elif base.endswith("/v3"):
    endpoint = f"{base}/{domain}/messages"
  else:
    endpoint = f"{base}/v3/{domain}/messages"
  key = settings.MAILGUN_API_KEY
  if isinstance(key, SecretStr):
    key = key.get_secret_value()
  fields = {
    "from": formataddr((settings.EMAILS_FROM_NAME or "Sunsowt", str(settings.EMAILS_FROM_EMAIL))),
    "to": recipient,
    "subject": subject,
    "html": rendered.html,
    "text": rendered.text,
    "h:Message-Id": f"<sunsowt-{message_id}@{domain}>",
    # Reset links and entry credentials must not be rewritten for analytics.
    "o:tracking": "no",
    "o:tracking-clicks": "no",
    "o:tracking-opens": "no",
  }
  # Mailgun accepts multipart fields even for messages without attachments.
  files = [(name, (None, value)) for name, value in fields.items()]
  if rendered.qr_attachment:
    # Inline CID for mail readers, plus a downloadable copy for the door.
    files.extend([("inline", rendered.qr_attachment), ("attachment", rendered.qr_attachment)])
  try:
    response = client.post(
      endpoint,
      auth=("api", key),
      files=files,
      timeout=httpx.Timeout(15, connect=5),
      follow_redirects=False,
    )
  except httpx.TransportError:
    raise DeliveryError("Mailgun connection failed or timed out", retryable=True) from None
  if response.status_code == 429 or response.status_code >= 500 or response.status_code == 408:
    raise DeliveryError(
      f"Mailgun temporarily unavailable (HTTP {response.status_code})", retryable=True
    )
  if not 200 <= response.status_code < 300:
    raise DeliveryError(
      f"Mailgun rejected the message (HTTP {response.status_code}); check sender and recipient access",
      retryable=False,
    )
  try:
    provider_id = response.json()["id"]
    if not isinstance(provider_id, str) or not provider_id or len(provider_id) > 256:
      raise ValueError
    return provider_id
  except (KeyError, ValueError, TypeError):
    raise DeliveryError("Mailgun returned an invalid acceptance receipt", retryable=True) from None
