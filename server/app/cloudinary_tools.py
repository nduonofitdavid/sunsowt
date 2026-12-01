"""Validated image uploads with optional Cloudinary configuration."""

import io
import logging
import warnings

import cloudinary.exceptions
import cloudinary.uploader
from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool
from urllib3.exceptions import HTTPError

from app.core.config import settings

logger = logging.getLogger(__name__)
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


def _validated_image(data: bytes, *, max_side: int | None = None) -> bytes:
  if not data:
    raise HTTPException(status_code=422, detail="The image is empty")
  if len(data) > MAX_IMAGE_BYTES:
    raise HTTPException(status_code=413, detail="Images must be no larger than 5 MB")
  try:
    with warnings.catch_warnings():
      warnings.simplefilter("error", Image.DecompressionBombWarning)
      with Image.open(io.BytesIO(data)) as image:
        if image.format not in ALLOWED_IMAGE_FORMATS:
          raise HTTPException(status_code=415, detail="Use a JPEG, PNG, or WebP image")
        if image.width * image.height > MAX_IMAGE_PIXELS:
          raise HTTPException(status_code=413, detail="The image dimensions are too large")
        image.verify()
      # Decode fully rather than accepting a valid header with a truncated payload.
      with Image.open(io.BytesIO(data)) as image:
        image.load()
        if max_side is not None:
          image = ImageOps.exif_transpose(image).convert("RGB")
          image.thumbnail((max_side, max_side))
          output = io.BytesIO()
          image.save(output, format="JPEG", quality=88, optimize=True)
          return output.getvalue()
  except (Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
    raise HTTPException(status_code=413, detail="The image dimensions are too large") from exc
  except (UnidentifiedImageError, OSError, ValueError, SyntaxError) as exc:
    raise HTTPException(status_code=415, detail="The file is not a valid supported image") from exc
  return data


def upload_image_to_cloudinary(file: bytes, cloud_context: dict, tags: list[str]) -> str | None:
  """Upload trusted-size decoded raster bytes; missing credentials are nonfatal.

  Retained as a synchronous helper for worker-generated QR images. API routes
  must use the async wrappers so decoding/network work is offloaded.
  """
  image = _validated_image(file)
  if not all(
    (settings.CLOUDINARY_CLOUD_NAME, settings.CLOUDINARY_API_KEY, settings.CLOUDINARY_API_SECRET)
  ):
    return None
  try:
    result = cloudinary.uploader.upload(
      io.BytesIO(image),
      cloud_name=settings.CLOUDINARY_CLOUD_NAME,
      api_key=settings.CLOUDINARY_API_KEY,
      api_secret=settings.CLOUDINARY_API_SECRET,
      secure=True,
      resource_type="image",
      unique_filename=True,
      overwrite=False,
      tags=tags,
      context=cloud_context,
      timeout=20,
    )
    url = result.get("secure_url")
    if isinstance(url, str) and url.startswith("https://"):
      return url
  except (cloudinary.exceptions.Error, HTTPError, OSError, ValueError) as exc:
    logger.warning("Image upload failed (%s)", type(exc).__name__)
  return None


def _upload_profile_image(file_bytes: bytes, firstname: str, lastname: str) -> str:
  image = _validated_image(file_bytes, max_side=1600)
  url = upload_image_to_cloudinary(
    image,
    cloud_context={"department": "profile_images", "firstname": firstname, "lastname": lastname},
    tags=["profile_images"],
  )
  if url is None:
    raise HTTPException(status_code=503, detail="Image uploads are temporarily unavailable")
  return url


async def upload_profile_image(file_bytes: bytes, firstname: str, lastname: str) -> str:
  return await run_in_threadpool(_upload_profile_image, file_bytes, firstname, lastname)


def _upload_event_image(file_bytes: bytes) -> str:
  """Strip metadata and bound event covers before sending them to Cloudinary."""
  image = _validated_image(file_bytes, max_side=2560)
  url = upload_image_to_cloudinary(
    image, cloud_context={"department": "event_images"}, tags=["event_images"]
  )
  if url is None:
    raise HTTPException(status_code=503, detail="Image uploads are temporarily unavailable")
  return url


async def upload_event_image(file_bytes: bytes) -> str:
  return await run_in_threadpool(_upload_event_image, file_bytes)
