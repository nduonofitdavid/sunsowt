"""Shared QR rendering; resolving a code never performs admission by itself."""

import hashlib
import hmac
import io
import uuid

import qrcode
from fastapi import HTTPException

from app.core.config import settings


def ticket_qr_signature(ticket_id: uuid.UUID, delivery_version: int) -> str:
  message = f"sunsowt-ticket-qr:{ticket_id}:{delivery_version}".encode()
  return hmac.new(settings.SECRET_KEY.encode(), message, hashlib.sha256).hexdigest()


def validate_ticket_qr(ticket_id: uuid.UUID, delivery_version: int, signature: str | None) -> None:
  # Legacy passes remain valid at revision zero. Revised passes require a signature
  # so an old recipient cannot guess the next revision and construct a new QR.
  if delivery_version == 0:
    return
  expected = ticket_qr_signature(ticket_id, delivery_version)
  if not signature or not signature.isascii() or not hmac.compare_digest(expected, signature):
    raise HTTPException(409, "This QR code is invalid. Ask the guest to open their latest ticket.")


def ticket_qr_image(ticket_id: uuid.UUID, delivery_version: int = 0) -> bytes:
  if type(delivery_version) is not int or delivery_version < 0:
    raise ValueError("Invalid ticket revision")
  url = f"{settings.FRONTEND_HOST}/tickets/verify/{ticket_id}"
  if delivery_version:
    url += f"?v={delivery_version}&sig={ticket_qr_signature(ticket_id, delivery_version)}"
  with io.BytesIO() as buffer:
    qrcode.make(url).save(buffer, format="PNG")
    return buffer.getvalue()
