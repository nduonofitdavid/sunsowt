from pathlib import Path
from jinja2 import Environment, FileSystemLoader
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

from .lib.qrcode_gen import make_ticket_qrcode

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

templates = Environment(
    loader=FileSystemLoader(BASE_DIR / "templates")
)

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
FRONTEND_URL = os.getenv('FRONTEND_URL')

if not all([
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASSWORD,
    FRONTEND_URL
]):
    raise Exception("Incomplete SMTP environment variables")


async def send_email(
    to_email: str,
    subject: str,
    template_name: str,
    context: dict,
    ticket_id: str | None=None,
):
    template = templates.get_template(template_name)

    if ticket_id:
        secure_url = make_ticket_qrcode(ticket_id)
        context['qr_code_url'] = secure_url
        context['ticket_url'] = FRONTEND_URL + "/tickets/verify/" + ticket_id # type: ignore

    html_context = template.render(**context)

    message = MIMEMultipart("alternative")
    message["Subject"] = subject
    message["From"] = SMTP_USER # type: ignore
    message["To"] = to_email

    html_part = MIMEText(html_context, "html")

    message.attach(html_part)

    await aiosmtplib.send(
        message,
        hostname=SMTP_HOST,
        port=SMTP_PORT,
        username=SMTP_USER,
        password=SMTP_PASSWORD,
        start_tls=True
    )
