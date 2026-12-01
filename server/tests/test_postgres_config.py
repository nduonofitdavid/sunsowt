"""Configuration checks never contact a database or read local environment files."""

import pytest
from pydantic import SecretStr, ValidationError
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.core.db import build_engine, database_connection_hint, normalize_database_url
from app.main import initialise_db

TEST_SECRET = "a-synthetic-secret-for-unit-tests-1234567890"
SUPABASE_URL = "postgresql://postgres:synthetic-password@db.example.supabase.co:5432/postgres"
SESSION_URL = (
  "postgresql://postgres.example:synthetic-password@aws-0-example.pooler.supabase.com:5432/postgres"
)


def test_session_pooler_override_works_with_existing_direct_setting(monkeypatch):
  monkeypatch.setenv("SUPABASE_DIRECT_CONNECTION_STRING", SUPABASE_URL)
  monkeypatch.setenv("SUPABASE_CONNECTION_STRING", SESSION_URL)
  settings = Settings(_env_file=None, ENVIRONMENT="test", SECRET_KEY=TEST_SECRET)
  assert settings.database_url.host == "aws-0-example.pooler.supabase.com"
  assert settings.database_url.username == "postgres.example"
  assert settings.database_url.port == 5432
  assert settings.database_url.query["sslmode"] == "require"
  assert "synthetic-password" not in repr(settings)


def test_legacy_direct_setting_remains_usable(monkeypatch):
  monkeypatch.delenv("SUPABASE_CONNECTION_STRING", raising=False)
  monkeypatch.setenv("SUPABASE_DIRECT_CONNECTION_STRING", SUPABASE_URL)
  settings = Settings(_env_file=None, ENVIRONMENT="test", SECRET_KEY=TEST_SECRET)
  assert settings.database_url.host == "db.example.supabase.co"


@pytest.mark.parametrize("suffix", ["", "/v3", "/v3/sandbox.example.com/messages"])
def test_mailgun_settings_support_dashboard_urls_without_exposing_keys(suffix):
  settings = Settings(
    _env_file=None,
    ENVIRONMENT="test",
    SECRET_KEY=TEST_SECRET,
    SUPABASE_CONNECTION_STRING=SUPABASE_URL,
    MAILGUN_API_KEY="private-mailgun-fixture-key",
    MAILGUN_SANDBOX_DOMAIN="sandbox.example.com",
    MAILGUN_BASE_URL=f"https://api.eu.mailgun.net{suffix}",
  )
  assert settings.emails_enabled is True
  assert settings.MAILGUN_BASE_URL == "https://api.eu.mailgun.net"
  assert settings.EMAILS_FROM_EMAIL == "postmaster@sandbox.example.com"
  assert "private-mailgun-fixture-key" not in repr(settings)


@pytest.mark.parametrize(
  "url",
  [
    "http://api.mailgun.net",
    "https://api.mailgun.net.evil.example",
    "https://api.mailgun.net?redirect=elsewhere",
  ],
)
def test_mailgun_configuration_cannot_send_credentials_to_other_endpoints(url):
  with pytest.raises(ValidationError):
    Settings(
      _env_file=None,
      ENVIRONMENT="test",
      SECRET_KEY=TEST_SECRET,
      SUPABASE_CONNECTION_STRING=SUPABASE_URL,
      MAILGUN_BASE_URL=url,
    )


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg2"])
def test_supabase_direct_connections_use_postgresql_driver_and_tls(scheme):
  url = normalize_database_url(
    SUPABASE_URL.replace("postgresql://", f"{scheme}://"), environment="test"
  )
  assert url.drivername == "postgresql+psycopg2"
  assert url.username == "postgres"
  assert url.database == "postgres"
  assert url.query["sslmode"] == "require"


def test_explicit_connection_settings_and_escaped_password_are_preserved():
  url = normalize_database_url(
    SecretStr(
      "postgresql://postgres:p%40ss%3Aword%25@db.example.supabase.co:5432/postgres"
      "?sslmode=verify-full&application_name=sunsowt"
    ),
    environment="production",
  )
  assert url.password == "p@ss:word%"
  assert url.query["sslmode"] == "verify-full"
  assert url.query["application_name"] == "sunsowt"


@pytest.mark.parametrize(
  "url",
  [
    "sqlite:///legacy.db",
    "mysql://example:password@localhost/app",
    "not-a-url",
    "postgresql:///postgres",
    "postgresql://localhost/postgres",
    "postgresql://postgres@localhost/",
  ],
)
def test_non_postgresql_or_incomplete_connections_are_rejected(url):
  with pytest.raises(ValueError):
    normalize_database_url(url, environment="test")


@pytest.mark.parametrize("sslmode", ["disable", "allow", "prefer"])
def test_production_cannot_downgrade_database_tls(sslmode):
  with pytest.raises(ValueError):
    normalize_database_url(f"{SUPABASE_URL}?sslmode={sslmode}", environment="production")


def test_disposable_test_connection_can_explicitly_disable_tls():
  url = normalize_database_url(
    "postgresql://sunsowt_test@127.0.0.1:55437/postgres?sslmode=disable",
    environment="test",
  )
  assert url.query["sslmode"] == "disable"


def test_application_does_not_fall_back_to_legacy_database_configuration(monkeypatch):
  monkeypatch.delenv("SUPABASE_CONNECTION_STRING", raising=False)
  monkeypatch.delenv("SUPABASE_DIRECT_CONNECTION_STRING", raising=False)
  monkeypatch.setenv("DATABASE_URL", "sqlite:///legacy.db")
  with pytest.raises(ValidationError):
    Settings(ENVIRONMENT="test", SECRET_KEY=TEST_SECRET)


def test_database_credentials_are_redacted_in_configuration_and_validation_errors():
  settings = Settings(
    ENVIRONMENT="test",
    SECRET_KEY=TEST_SECRET,
    SUPABASE_DIRECT_CONNECTION_STRING=SUPABASE_URL,
  )
  assert "synthetic-password" not in repr(settings)
  invalid_url = "mysql://postgres:private-invalid-password@localhost/postgres"
  with pytest.raises(ValidationError) as error:
    Settings(
      ENVIRONMENT="test",
      SECRET_KEY=TEST_SECRET,
      SUPABASE_DIRECT_CONNECTION_STRING=invalid_url,
    )
  assert "private-invalid-password" not in str(error.value)


def test_engine_creation_normalizes_postgresql_without_opening_a_connection():
  engine = build_engine(SUPABASE_URL)
  try:
    assert engine.url.drivername == "postgresql+psycopg2"
    assert engine.url.query["sslmode"] == "require"
    assert "synthetic-password" not in str(engine.url)
  finally:
    engine.dispose()


@pytest.mark.parametrize(
  "reason,expected",
  [
    ("Network is unreachable", "Session pooler"),
    ("No route to host", "Session pooler"),
    ("password authentication failed", "authentication failed"),
    ("Tenant or user not found", "project-qualified username"),
    ("could not translate host name", "DNS"),
    ("timeout expired", "timed out"),
    ("connection refused", "Unable to connect"),
  ],
)
def test_connection_diagnostics_are_actionable_and_hide_driver_credentials(reason, expected):
  error = OperationalError(
    "synthetic SQL", {}, Exception(f"{reason}; password=private-driver-secret")
  )
  message = database_connection_hint(error)
  assert expected in message
  assert "private-driver-secret" not in message


def test_startup_reports_unreachable_network_without_exposing_raw_driver_error():
  class UnreachableDatabase:
    class dialect:
      name = "postgresql"

    def connect(self):
      raise OperationalError(
        "synthetic SQL", {}, Exception("Network is unreachable; password=private-driver-secret")
      )

  with pytest.raises(RuntimeError, match="Session pooler") as result:
    initialise_db(UnreachableDatabase())
  assert "private-driver-secret" not in str(result.value)
  assert result.value.__suppress_context__ is True
