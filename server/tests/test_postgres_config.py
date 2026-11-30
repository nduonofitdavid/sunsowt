"""Configuration checks never contact a database or read local environment files."""

import pytest
from pydantic import SecretStr, ValidationError

from app.core.config import Settings
from app.core.db import build_engine, normalize_database_url

TEST_SECRET = "a-synthetic-secret-for-unit-tests-1234567890"
SUPABASE_URL = "postgresql://postgres:synthetic-password@db.example.supabase.co:5432/postgres"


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
