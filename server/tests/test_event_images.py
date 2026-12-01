"""Event covers are validated locally and uploaded only by administrators."""

import asyncio
import inspect
import io
from tempfile import SpooledTemporaryFile
from unittest.mock import AsyncMock, Mock

import pytest
from fastapi import HTTPException, Request, Response, UploadFile
from PIL import Image

from app import cloudinary_tools
from app.api.routes import admin


def test_cover_upload_returns_url_and_releases_database(monkeypatch):
  session = Mock()

  async def upload(data):
    session.rollback.assert_called_once()
    assert data == b"photo"
    return "https://images.example.com/event.jpg"

  monkeypatch.setattr(admin, "upload_event_image", upload)
  monkeypatch.setattr(
    admin, "run_in_threadpool", AsyncMock(side_effect=lambda function: function())
  )
  with SpooledTemporaryFile(max_size=1024) as image:
    image.write(b"photo")
    image.seek(0)
    result = asyncio.run(
      inspect.unwrap(admin.upload_event_cover)(
        request=Request({"type": "http"}),
        response=Response(),
        session=session,
        image=UploadFile(file=image),
      )
    )
  assert result == {"image_path": "https://images.example.com/event.jpg"}


@pytest.mark.parametrize(
  "data,status", [(b"not an image", 415), (b"x" * (5 * 1024 * 1024 + 1), 413)]
)
def test_invalid_covers_never_reach_cloudinary(data, status, monkeypatch):
  uploader = Mock()
  monkeypatch.setattr(cloudinary_tools.cloudinary.uploader, "upload", uploader)
  with pytest.raises(HTTPException) as error:
    cloudinary_tools._upload_event_image(data)
  assert error.value.status_code == status
  uploader.assert_not_called()


def test_cover_upload_resizes_and_removes_metadata(monkeypatch):
  for setting in ("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"):
    monkeypatch.setattr(cloudinary_tools.settings, setting, "test-value")
  source = io.BytesIO()
  image = Image.new("RGB", (3000, 1500), "orange")
  exif = Image.Exif()
  exif[0x010E] = "Private camera details"
  image.save(source, format="JPEG", exif=exif)

  def upload(data, **kwargs):
    with Image.open(data) as sanitized:
      assert sanitized.size == (2560, 1280)
      assert not sanitized.getexif()
    assert kwargs["tags"] == ["event_images"]
    return {"secure_url": "https://images.example.com/event.jpg"}

  monkeypatch.setattr(cloudinary_tools.cloudinary.uploader, "upload", upload)
  assert (
    cloudinary_tools._upload_event_image(source.getvalue())
    == "https://images.example.com/event.jpg"
  )


def test_cover_upload_reports_missing_cloudinary_configuration(monkeypatch):
  monkeypatch.setattr(cloudinary_tools.settings, "CLOUDINARY_CLOUD_NAME", None)
  image = io.BytesIO()
  Image.new("RGB", (10, 10), "orange").save(image, format="PNG")
  with pytest.raises(HTTPException) as error:
    cloudinary_tools._upload_event_image(image.getvalue())
  assert error.value.status_code == 503
