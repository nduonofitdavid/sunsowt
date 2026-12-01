"""Small regressions for middleware and post-commit delivery, without live I/O."""

import asyncio
from unittest.mock import MagicMock

import httpx
import pytest
from fastapi import BackgroundTasks
from limits.errors import StorageError
from pydantic import SecretStr

from app.api import deps
from app.core.config import settings
from app.core.rate_limit import limiter
from app.main import create_app


@pytest.mark.parametrize("queued", [False, True])
def test_only_queued_mail_registers_background_work(monkeypatch, queued):
  session = MagicMock()
  session.info = {"notifications_queued": queued}
  context = MagicMock()
  context.__enter__.return_value = session
  monkeypatch.setattr(deps, "Session", lambda _: context)
  monkeypatch.setattr(settings, "MAILGUN_API_KEY", SecretStr("fixture"))
  monkeypatch.setattr(settings, "MAILGUN_SANDBOX_DOMAIN", "sandbox.example.com")
  monkeypatch.setattr(settings, "EMAILS_FROM_EMAIL", "postmaster@sandbox.example.com")
  tasks = BackgroundTasks()
  dependency = deps.get_session(tasks)
  assert next(dependency) is session
  assert tasks.tasks == []
  with pytest.raises(StopIteration):
    next(dependency)
  assert len(tasks.tasks) == int(queued)
  context.__exit__.assert_called_once()


def test_failed_request_does_not_start_mail_delivery(monkeypatch):
  session = MagicMock()
  session.info = {"notifications_queued": True}
  context = MagicMock()
  context.__enter__.return_value = session
  context.__exit__.return_value = False
  monkeypatch.setattr(deps, "Session", lambda _: context)
  tasks = BackgroundTasks()
  dependency = deps.get_session(tasks)
  next(dependency)
  with pytest.raises(ValueError):
    dependency.throw(ValueError("business transaction failed"))
  assert tasks.tasks == []


@pytest.mark.parametrize("storage_failure", [False, True])
def test_asgi_middleware_preserves_limits_safe_errors_and_timings(monkeypatch, storage_failure):
  application = create_app(MagicMock())

  @application.get("/probe")
  async def probe():
    return {"status": "ok"}

  limiter.reset()
  if storage_failure:

    def unavailable(*_args, **_kwargs):
      raise StorageError(ConnectionError("redis://private-credentials@internal-host"))

    monkeypatch.setattr(limiter.limiter, "hit", unavailable)

  async def request():
    transport = httpx.ASGITransport(app=application)
    async with httpx.AsyncClient(transport=transport, base_url="http://fixture") as client:
      return await client.get("/probe")

  response = asyncio.run(request())
  assert response.headers["server-timing"].startswith("app;dur=")
  assert response.headers["x-content-type-options"] == "nosniff"
  if storage_failure:
    assert response.status_code == 503
    assert response.headers["retry-after"] == "60"
    assert "private-credentials" not in response.text
  else:
    assert response.status_code == 200
    assert response.headers["x-ratelimit-limit"] == "120"
