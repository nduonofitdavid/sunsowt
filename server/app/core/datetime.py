"""Normalize timestamps to UTC for comparisons and public API responses."""

from datetime import UTC, datetime


def as_utc(value: datetime) -> datetime:
  """Preserve historical UTC timestamps and normalize offset-aware timestamps."""
  return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
