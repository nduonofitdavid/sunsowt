"""Shared SlowAPI configuration for request protection.

Client addresses come from the ASGI scope. Configure trusted proxy addresses on
the server rather than trusting arbitrary X-Forwarded-For headers here.
"""

import os

from fastapi import Request
from fastapi.responses import JSONResponse
from limits.errors import StorageError
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings

limiter = Limiter(
  key_func=get_remote_address,
  default_limits=[f"{settings.RATE_LIMIT_REQUESTS}/minute"],
  key_style="endpoint",
  headers_enabled=True,
  storage_uri=settings.RATE_LIMIT_STORAGE_URI,
  storage_options={
    "wrap_exceptions": True,
    **(
      {"socket_connect_timeout": 3, "socket_timeout": 3}
      if settings.RATE_LIMIT_STORAGE_URI.startswith(("redis://", "rediss://"))
      else {}
    ),
  },
  enabled=settings.RATE_LIMIT_ENABLED,
  # Runtime configuration is owned by Settings; never implicitly load .env.
  config_filename=os.devnull,
)


def storage_unavailable_handler(_request: Request, _error: StorageError) -> JSONResponse:
  """Fail closed without disclosing infrastructure credentials or errors."""
  return JSONResponse(
    {"detail": "Request protection is temporarily unavailable. Please try again shortly."},
    status_code=503,
    headers={"Retry-After": "60"},
  )
