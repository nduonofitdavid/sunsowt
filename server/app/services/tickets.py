"""Shared QR rendering; resolving a code never performs admission by itself."""

import io
import uuid

import qrcode

from app.core.config import settings


def ticket_qr_image(ticket_id: uuid.UUID) -> bytes:
  url = f"{settings.FRONTEND_HOST}/tickets/verify/{ticket_id}"
  with io.BytesIO() as buffer:
    qrcode.make(url).save(buffer, format="PNG")
    return buffer.getvalue()
