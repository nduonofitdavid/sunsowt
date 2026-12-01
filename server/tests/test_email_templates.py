"""Focused checks for shared email layout and actionable plain-text alternatives."""

from app.core.config import settings
from app.services.emails.rendering import render_email


def test_security_alert_plain_text_has_its_action_link_without_hidden_preview():
  rendered = render_email("login.html", {"device": "Firefox", "date": "01 December 2026"})

  assert f"{settings.FRONTEND_HOST}/auth/reset-password" in rendered.text
  assert f"{settings.FRONTEND_HOST}/auth/login" not in rendered.text
  assert "A new sign-in was recorded" not in rendered.text
  assert "Device Firefox" in rendered.text
  assert "max-width:540px" in rendered.html


def test_shared_details_escape_event_text_and_revocation_has_no_entry_credentials():
  rendered = render_email(
    "revoked_ticket.html",
    {"event_name": '<script>alert("event")</script>', "event_date": "01 December 2026"},
  )

  assert "<script>" not in rendered.html
  assert "&lt;script&gt;" in rendered.html
  assert "cannot be used to enter" in rendered.text
  assert "cid:" not in rendered.html
  assert rendered.qr_attachment is None
  assert "support@sunsowt.com" in rendered.text
