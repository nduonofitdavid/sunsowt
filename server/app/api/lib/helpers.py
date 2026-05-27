import cloudinary
from dotenv import load_dotenv
import cloudinary.uploader
import os
import secrets
import string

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


# def to_uuid4(id: str) -> uuid.UUID:
#     return uuid.UUID(id, version=4)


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


if __name__ == "__main__":
    print(generate_username())
    print(generate_password())