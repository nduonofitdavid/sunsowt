"""Generate ticket codes locally; never upload an entry credential publicly."""

import io

import qrcode


def make_ticket_qrcode(ticket_id: str) -> bytes:
  image = qrcode.make(ticket_id)
  with io.BytesIO() as buffer:
    image.save(buffer, format="PNG")
    return buffer.getvalue()
