import cloudinary
import cloudinary.uploader
import os
from dotenv import load_dotenv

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

async def upload_image_to_cloudinary(file: bytes, cloud_context: dict, tags: list[str]) -> str | None:
    try:
        response = cloudinary.uploader.upload(
            file,
             use_filename=True,
             tags=tags,
             context=cloud_context
        )
        return response['secure_url']
    except:
        return