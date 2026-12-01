import os
import uuid
from datetime import UTC, datetime, timedelta

# Never load environment files or use the developer's database/integrations.
os.environ["HHIKER_ENV_FILE"] = ""
os.environ["ENVIRONMENT"] = "test"
os.environ["SECRET_KEY"] = "test-secret-not-for-production-1234567890"
os.environ["SUPABASE_DIRECT_CONNECTION_STRING"] = (
  "postgresql://fixture:fixture@127.0.0.1:1/configuration_only?sslmode=disable"
)
os.environ.pop("SUPABASE_CONNECTION_STRING", None)
os.environ.pop("MAILGUN_API_KEY", None)
os.environ.pop("MAILGUN_DOMAIN", None)
os.environ.pop("MAILGUN_SANDBOX_DOMAIN", None)
os.environ["MAILGUN_BASE_URL"] = "https://api.mailgun.net"
os.environ["MAILGUN_BACKGROUND_DISPATCH"] = "false"
os.environ["RATE_LIMIT_STORAGE_URI"] = "memory://"
os.environ["PAYSTACK_SECRET_KEY"] = "sk_test_fixture_only"
os.environ.pop("ADMIN_USER", None)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.schema import CreateSchema, DropSchema
from sqlmodel import Session, SQLModel

from app.api.deps import get_session
from app.core.config import settings
from app.core.db import build_engine
from app.core.rate_limit import limiter
from app.core.security import create_access_token, get_hashed_password
from app.main import create_app
from app.model import Event, EventType, TicketPrice, TicketType, User


@pytest.fixture(scope="session")
def postgres_test_url():
  """Integration tests require an explicitly supplied disposable PostgreSQL DB."""
  value = os.environ.get("TEST_DATABASE_URL")
  if not value:
    pytest.skip("Set TEST_DATABASE_URL to a disposable PostgreSQL database to run DB tests")
  try:
    url = make_url(value)
    if url.drivername not in {"postgres", "postgresql", "postgresql+psycopg2"}:
      raise ValueError("PostgreSQL required")
  except (SQLAlchemyError, ValueError):
    pytest.fail("TEST_DATABASE_URL must be a valid PostgreSQL connection URL", pytrace=False)
  return url


@pytest.fixture
def empty_db_engine(postgres_test_url):
  """Use a new schema per test, including independent connections and threads.

  Never reuse the application DSN or create/drop tables in the public schema.
  Only this fixture's randomly named schema can be removed during cleanup.
  """
  schema = f"test_sunsowt_{uuid.uuid4().hex}"
  admin_engine = build_engine(postgres_test_url.render_as_string(hide_password=False))
  isolated_url = postgres_test_url.update_query_dict({"options": f"-csearch_path={schema}"})
  engine = build_engine(isolated_url.render_as_string(hide_password=False))
  schema_created = False
  try:
    try:
      with admin_engine.begin() as connection:
        connection.execute(CreateSchema(schema))
      schema_created = True
    except SQLAlchemyError:
      pytest.fail(
        "TEST_DATABASE_URL is unavailable or its user cannot create test schemas",
        pytrace=False,
      )
    yield engine
  finally:
    engine.dispose()
    if schema_created:
      with admin_engine.begin() as connection:
        connection.execute(DropSchema(schema, cascade=True))
    admin_engine.dispose()


@pytest.fixture
def db_engine(empty_db_engine):
  SQLModel.metadata.create_all(empty_db_engine)
  yield empty_db_engine


@pytest.fixture
def session(db_engine):
  with Session(db_engine) as current:
    yield current


@pytest.fixture
def client(db_engine, monkeypatch):
  monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)
  limiter.reset()
  application = create_app(db_engine)

  def override_session():
    with Session(db_engine) as current:
      yield current

  application.dependency_overrides[get_session] = override_session
  with TestClient(application, raise_server_exceptions=False) as test_client:
    yield test_client


@pytest.fixture(scope="session")
def password_hash():
  return get_hashed_password("StrongPassword123!")


@pytest.fixture
def user(session, password_hash):
  current = User(
    firstname="Test",
    lastname="Guest",
    username="test_guest",
    email="guest@example.com",
    hashed_password=password_hash,
    password_is_set=True,
  )
  session.add(current)
  session.commit()
  session.refresh(current)
  return current


@pytest.fixture
def admin(session, password_hash):
  current = User(
    firstname="Test",
    lastname="Admin",
    username="test_admin",
    email="admin@example.com",
    hashed_password=password_hash,
    password_is_set=True,
    is_admin=True,
  )
  session.add(current)
  session.commit()
  session.refresh(current)
  return current


@pytest.fixture
def user_headers(user):
  return {
    "Authorization": f"Bearer {create_access_token({'sub': str(user.id), 'ver': user.auth_version})}"
  }


@pytest.fixture
def admin_headers(admin):
  return {
    "Authorization": f"Bearer {create_access_token({'sub': str(admin.id), 'ver': admin.auth_version})}"
  }


@pytest.fixture
def seed_event(session, admin):
  event_type = EventType(name="DJ nights")
  ticket_type = TicketType(name="general", title="General Admission")
  session.add(event_type)
  session.add(ticket_type)
  session.commit()
  event = Event(
    event_type=event_type.id,
    image_path="https://example.com/event.jpg",
    title="Test night",
    description="Music and dancing",
    location="Lagos",
    start_date=datetime.now(UTC) + timedelta(days=1),
    end_date=datetime.now(UTC) + timedelta(days=2),
    ticket_count=100,
    created_by=admin.id,
    is_active=True,
  )
  session.add(event)
  session.commit()
  session.add(
    TicketPrice(
      event_id=event.id,
      ticket_type_id=ticket_type.id,
      ticket_type_name=ticket_type.name,
      price=5000,
    )
  )
  session.commit()
  session.refresh(event)
  return event
