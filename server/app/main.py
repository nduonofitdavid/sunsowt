"""Application factory and infrastructure lifecycle, independent of optional services."""

import asyncio
import json
import logging
from contextlib import asynccontextmanager
from time import perf_counter

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from limits.errors import StorageError
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIASGIMiddleware
from sqlalchemy import func, inspect, text
from sqlalchemy.exc import OperationalError
from sqlmodel import Session, select

from app.api.main import api_router
from app.core.config import settings
from app.core.db import database_connection_hint, engine
from app.core.rate_limit import limiter, storage_unavailable_handler
from app.core.security import get_hashed_password
from app.model import User, UserIn
from app.services.notifications import deliver_pending

logger = logging.getLogger(__name__)


def initialise_db(database_engine):
  if database_engine.dialect.name != "postgresql":
    raise RuntimeError("Sunsowt requires a Supabase PostgreSQL connection")
  
  required = {
    "user": {"auth_version"},
    "transaction": {
      "attendee_data",
      "reservation_expires_at",
      "verification_token_hash",
      "review_reason",
    },
    "ticket": {"sequence_number", "recipient_user_id", "delivery_version"},
    "event": {"created_by", "is_full", "gallery_images"},
    "eventrecord": {"action_type", "performed_by"},
    "notificationoutbox": {
      "context",
      "claimed_at",
      "claim_token",
      "failed_at",
      "provider_message_id",
    },
  }
  
  try:
    with database_engine.connect() as connection:
      schema = inspect(connection)
      tables = set(schema.get_table_names())
      for table, columns in required.items():
        if table not in tables or not columns <= {
          item["name"] for item in schema.get_columns(table)
        }:
          raise RuntimeError(
            "Database migration required: run `uv run alembic upgrade head` from server/"
          )
  except OperationalError as error:
    raise RuntimeError(database_connection_hint(error)) from None
  
  if not settings.ADMIN_USER:
    return
  
  credentials = json.loads(settings.ADMIN_USER)
  validated = UserIn.model_validate(credentials)
  with Session(database_engine) as session:
    existing = session.exec(
      select(User).where(func.lower(User.email) == str(validated.email).lower())
    ).first()
    if existing:
      # ADMIN_USER explicitly designates the deployment's administrator. Preserve
      # an existing account's password, profile and disabled state when granting it.
      if not existing.is_admin:
        existing.is_admin = True
        session.add(existing)
        session.commit()
      return
    
    session.add(
      User(
        firstname=validated.firstname,
        lastname=validated.lastname,
        email=str(validated.email),
        username=credentials.get("username", "sunsowt_admin"),
        hashed_password=get_hashed_password(validated.password),
        is_admin=True,
        password_is_set=True,
      )
    )
    session.commit()


class RequestSafetyMiddleware:
  def __init__(self, app):
    self.app = app

  async def __call__(self, scope, receive, send):
    if scope["type"] != "http":
      await self.app(scope, receive, send)
      return
    started_at = perf_counter()

    async def safe_send(message):
      if message["type"] == "http.response.start":
        headers = list(message.get("headers", []))
        headers.extend(
          [
            (b"x-content-type-options", b"nosniff"),
            (b"referrer-policy", b"no-referrer"),
            (b"server-timing", f"app;dur={(perf_counter() - started_at) * 1000:.1f}".encode()),
          ]
        )
        if (
          "/users/" in scope["path"]
          or "/auth/" in scope["path"]
          or "/payments/" in scope["path"]
          or "/admin/" in scope["path"]
        ):
          if not any(name.lower() == b"cache-control" for name, _value in headers):
            headers.append((b"cache-control", b"no-store"))
        message["headers"] = headers
      await send(message)

    if scope["method"] in {"POST", "PUT", "PATCH"}:
      headers = dict(scope.get("headers", []))
      multipart = b"multipart/form-data" in headers.get(b"content-type", b"")
      maximum = 6 * 1024 * 1024 if multipart else 1024 * 1024
      frames, size = [], 0
      
      while True:
        frame = await receive()
        if frame["type"] == "http.disconnect":
          return
        size += len(frame.get("body", b""))
        if size > maximum:
          await JSONResponse({"detail": "Request body is too large"}, status_code=413)(
            scope, receive, safe_send
          )
          return
        frames.append(frame.get("body", b""))
        if not frame.get("more_body", False):
          break
      replayed = False

      async def replay():
        nonlocal replayed
        if not replayed:
          replayed = True
          return {"type": "http.request", "body": b"".join(frames), "more_body": False}
        return await receive()

      await self.app(scope, replay, safe_send)
    else:
      await self.app(scope, receive, safe_send)


def create_app(database_engine=engine) -> FastAPI:
  async def dispatch_notifications():
    while True:
      try:
        # Slow provider requests must not consume the AnyIO worker tokens used
        # by synchronous routes and authentication/database dependencies.
        await asyncio.to_thread(deliver_pending, database_engine, limit=20)
      except Exception as error:
        logger.warning("Notification dispatch unavailable (%s)", type(error).__name__)
      await asyncio.sleep(settings.MAILGUN_POLL_SECONDS)

  @asynccontextmanager
  async def lifespan(app):
    initialise_db(database_engine)
    dispatcher = None
    if settings.emails_enabled and settings.MAILGUN_BACKGROUND_DISPATCH:
      dispatcher = asyncio.create_task(dispatch_notifications())
    try:
      yield
    finally:
      if dispatcher is not None:
        dispatcher.cancel()
        try:
          await dispatcher
        except asyncio.CancelledError:
          pass

  app = FastAPI(title=settings.PROJECT_NAME, lifespan=lifespan)
  app.state.limiter = limiter
  app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
  app.add_exception_handler(StorageError, storage_unavailable_handler)
  app.add_middleware(SlowAPIASGIMiddleware)
  # Time the full application stack, including request protection.
  app.add_middleware(RequestSafetyMiddleware)
  app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS or [settings.FRONTEND_HOST],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Verification-Token"],
    expose_headers=["Retry-After", "X-RateLimit-Limit", "X-RateLimit-Remaining", "Server-Timing"],
  )

  @app.exception_handler(RequestValidationError)
  async def validation_error(_request: Request, error: RequestValidationError):
    # Pydantic's default `input` field would echo passwords or reset tokens.
    details = [
      {"loc": item["loc"], "msg": item["msg"], "type": item["type"]} for item in error.errors()
    ]
    return JSONResponse(
      content={"detail": details}, status_code=status.HTTP_422_UNPROCESSABLE_CONTENT
    )

  @app.exception_handler(Exception)
  async def unhandled_error(request: Request, error: Exception):
    logger.error("Unhandled %s on %s", type(error).__name__, request.url.path)
    return JSONResponse(
      content={"detail": "The request could not be completed. Please try again later."},
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )

  @app.get("/health", tags=["health"])
  @limiter.exempt
  def health():
    with Session(database_engine) as session:
      session.exec(text("SELECT 1"))
    return {"status": "ok"}

  app.include_router(api_router, prefix=settings.API_V1_STR)
  return app


app = create_app()
