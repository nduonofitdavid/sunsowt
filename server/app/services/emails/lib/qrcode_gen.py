import io
import qrcode
from cloudinary_tools import upload_image_to_cloudinary

import os
from dotenv import load_dotenv

load_dotenv()

FRONTEND_URL = os.getenv('FRONTEND_URL')
if not FRONTEND_URL:
    raise Exception("Incomplete environment variable")

def make_ticket_qrcode(id: str, ):
    url_to_encode = FRONTEND_URL + "/tickets/verify/" + id # type: ignore
    qr = qrcode.make(url_to_encode)
    buf = io.BytesIO()
    qr.save(buf, format="PNG") # type: ignore
    buf.seek(0)

    secure_url = upload_image_to_cloudinary(
        buf.getvalue(),
        tags=['ticket qrcode', 'qrcodes'],
        cloud_context={
            "department": "qr_codes"
        }
    )

    if not secure_url:
        secure_url = ''

    return secure_url
