"""ASGI entry point for hosts that discover a root-level index module."""

from app.main import app

__all__ = ["app"]
