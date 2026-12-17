from fastapi import APIRouter, HTTPException, status
from app.api.deps import SessionDep
from app.model import ContactUsIn, ContactUs

import re

router = APIRouter(prefix="/general", tags=['general'])

@router.post("/contact-us", status_code=status.HTTP_201_CREATED)
def contact_us(session: SessionDep, payload: ContactUsIn):
  """store message sent in the contact us form."""
  phone = payload.phone
  phone_regex = r"^(?:(?:\+234|0)[7-9][01]\d{8})$"
  if not re.fullmatch(phone_regex, phone):
    raise HTTPException(detail="The phone number provided is not valid", status_code=status.HTTP_400_BAD_REQUEST)

  message = ContactUs(**payload.model_dump())
  session.add(message)
  session.commit()
  return {"detail": "success"}

