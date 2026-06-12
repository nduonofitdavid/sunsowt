import cloudinary
from dotenv import load_dotenv
import cloudinary.uploader
import os
import secrets
import string
from datetime import datetime

load_dotenv()

cloud_name=os.getenv('CLOUDINARY_CLOUD_NAME')
cloud_key=os.getenv('CLOUDINARY_API_KEY')
cloud_api_secret=os.getenv('CLOUDINARY_API_SECRET')

if not cloud_name or not cloud_key or not cloud_api_secret:
    raise Exception('Incomplete environment variables')


config = cloudinary.config(
    cloud_name=cloud_name,
    api_key=cloud_key,
    api_secret=cloud_api_secret,
    secure=True,
    )

async def upload_image_to_cloudinary(file: bytes, user_firstname, user_lastname) -> str | None:
    user_name = user_firstname + user_lastname
    try:
        response = cloudinary.uploader.upload(
            file,
             use_filename=True,
             tags=['profile_pictures'],
             context={
                 'department': 'profile',
                 'user': user_name
             }
        )
        return response['secure_url']
    except:
        return
    

def generate_password(length=16):
    alphabet = (
        string.ascii_letters
        + string.digits
        + "!@#$%^&*"
    )

    return ''.join(
        secrets.choice(alphabet)
        for _ in range(length)
    )


adjectives = [
    "fast", "silent", "smart", "cool",
    "wild", "rapid", "brave", "dark",
    "frozen", "golden", "electric"
]

nouns = [
    "lion", "tiger", "wolf", "eagle",
    "falcon", "panther", "shark",
    "dragon", "cobra", "phoenix"
]

def generate_username():
    return (
        f"{secrets.choice(adjectives)}_"
        f"{secrets.choice(nouns)}_"
        f"{secrets.token_hex(3)}"
    )


def generate_ticket_context(
    event_img: str,
    event_title: str,
    event_description: str,
    event_date: datetime,
    event_time: datetime,
    event_location: str,
    firstname: str,
    lastname: str,
    ticket_class: str,
    purchase_date: datetime
):
    cntxt = {
        "event_image": event_img,
        "event_title": event_title,
        "event_description": event_description,
        "event_date": event_date,
        "event_time": event_time.strftime("%H:%M:%S"),
        "event_location": event_location,
        "firstname": firstname,
        "lastname": lastname,
        "ticket_class": ticket_class,
        "purchase_date": purchase_date.strftime("%d/%m/%Y"),
    }

    return cntxt


if __name__ == "__main__":
    ...
