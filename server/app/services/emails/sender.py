from pathlib import Path
from jinja2 import Environment, FileSystemLoader
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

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

if not all([
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASSWORD
]):
    raise Exception("Incomplete SMTP environment variables")


async def send_email(
    to_email: str,
    subject: str,
    template_name: str,
    context: dict
):
    template = templates.get_template(template_name)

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
