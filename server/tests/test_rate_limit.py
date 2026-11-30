"""HTTP regressions for SlowAPI quotas, headers, and safe client identity."""

import uuid

import pytest
from limits.errors import StorageError

from app import crud
from app.core.rate_limit import limiter


def test_authentication_limit_cannot_be_bypassed_with_forwarded_headers(client, monkeypatch):
  attempts = 0

  async def reject_credentials(**_kwargs):
    nonlocal attempts
    attempts += 1
    return None

  monkeypatch.setattr(crud, "authenticate", reject_credentials)
  payload = {"username": "private@example.com", "password": "private-password"}
  for index in range(10):
    response = client.post(
      "/api/v1/auth/login/access-token",
      data=payload,
      headers={"X-Forwarded-For": f"192.0.2.{index}"},
    )
    assert response.status_code == 401

  limited = client.post("/api/v1/auth/login/access-token", data=payload)
  assert limited.status_code == 429
  assert int(limited.headers["retry-after"]) > 0
  assert limited.headers["x-ratelimit-limit"] == "10"
  assert limited.headers["x-ratelimit-remaining"] == "0"
  assert attempts == 10
  assert "private@example.com" not in limited.text
  assert "private-password" not in limited.text


def test_default_limit_uses_the_endpoint_instead_of_individual_uuid_paths(client):
  for _ in range(120):
    response = client.get(f"/api/v1/events/{uuid.uuid4()}")
    assert response.status_code == 404
  limited = client.get(f"/api/v1/events/{uuid.uuid4()}")
  assert limited.status_code == 429
  assert int(limited.headers["retry-after"]) > 0


def test_payment_verification_limit_covers_different_transaction_references(client):
  for _ in range(30):
    response = client.get(f"/api/v1/payments/verify/{uuid.uuid4().hex}")
    assert response.status_code == 404
  limited = client.get(f"/api/v1/payments/verify/{uuid.uuid4().hex}")
  assert limited.status_code == 429
  assert limited.headers["x-ratelimit-limit"] == "30"


def test_health_checks_do_not_exhaust_request_quotas(client):
  for _ in range(125):
    response = client.get("/health")
    assert response.status_code == 200
    assert "x-ratelimit-limit" not in response.headers
  assert client.get("/api/v1/events/").status_code == 200


def test_decorated_json_responses_include_rate_limit_headers(client):
  response = client.post(
    "/api/v1/auth/sign-up",
    json={
      "firstname": "New",
      "lastname": "Guest",
      "email": "new@example.com",
      "password": "StrongPassword123!",
    },
  )
  assert response.status_code == 201
  assert response.headers["x-ratelimit-limit"] == "5"
  assert response.headers["x-ratelimit-remaining"] == "4"


def test_rate_limiting_can_be_disabled_for_local_development(client, monkeypatch):
  monkeypatch.setattr(limiter, "enabled", False)
  for _ in range(35):
    assert client.get(f"/api/v1/payments/verify/{uuid.uuid4().hex}").status_code == 404


@pytest.mark.parametrize("path", ["/api/v1/events/", "/api/v1/payments/verify/private-reference"])
def test_storage_failure_fails_closed_without_exposing_credentials(client, monkeypatch, path):
  def unavailable(*_args, **_kwargs):
    raise StorageError(ConnectionError("redis://user:private-password@internal-host"))

  monkeypatch.setattr(limiter.limiter, "hit", unavailable)
  response = client.get(path)
  assert response.status_code == 503
  assert response.headers["retry-after"] == "60"
  assert "private-password" not in response.text
  assert "internal-host" not in response.text
  assert client.get("/health").status_code == 200
