from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse
from sqlmodel import select

from api.deps import SessionDep, get_current_user
from api.lib.helpers import upload_image_to_cloudinary
from app.core.security import get_hashed_password
from app.crud import authenticate
from model import Event, Ticket, User

router = APIRouter(
    prefix='/users',
    tags=['users']
)



@router.get('/my-tickets')
async def get_user_ticket(
    session: SessionDep, 
    user: Annotated[User, Depends(get_current_user)],
    event_title: str | None = None,
    ticket_type: str | None = None
):
    
    query = (
        select(
            Ticket,
            Event.title,
            Event.image_path,
            Event.location,
            Event.start_date,
            Event.end_date,
        )
        .join(Event, Event.id == Ticket.event_id)
        .where(Ticket.user_id == user.id)
    )

    if event_title:
        query = query.where(
            Event.title.ilike(f"%{event_title}%")
        )

    if ticket_type:
        query = query.where(
            Ticket.ticket_type.ilike(f"%{ticket_type}%")
        )
    
    tickets = session.exec(query).all()

    results = []

    for (
        ticket,
        event_title,
        image_path,
        location,
        start_date,
        end_date,
    ) in tickets:
        
        results.append({
            "ticket_id": str(ticket.id),
            "event_id": str(ticket.event_id),
            "event_title": event_title,
            "event_image": image_path,
            "location": location,
            "ticket_type": ticket.ticket_type,
            "ticket_count": ticket.ticket_count,
            "total_price": ticket.total_price,
            "is_paid": ticket.is_paid,
            "date_created": ticket.date_created.isoformat(),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        })

    return JSONResponse(
        content={
            "count": len(results),
            "tickets": results
        },
        status_code=status.HTTP_200_OK
    )



@router.put('/edit-profile')
async def edit_user_profile(
    session: SessionDep, 
    user: Annotated[User, Depends(get_current_user)], 
    firstname: str = Form(...), 
    lastname: str = Form(...), 
    old_password: str | None = Form(None), 
    new_password: str | None = Form(None),
    profile_image: UploadFile | None = File(None)
):
    user_stored = session.exec(
        select(User)
        .where(User.email == user.email)
    ).first()

    if not user_stored:
        raise HTTPException(
            detail="sorry user not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

    if new_password and old_password:

        if not await authenticate(session=session, email=user.email,password=old_password):
            
            raise HTTPException(
                detail='sorry your old password did not match',
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        new_password_hashed = get_hashed_password(new_password)
        user_stored.hashed_password = new_password_hashed

    user_stored.firstname = firstname
    user_stored.lastname = lastname
    

    if profile_image:
        n_profile_image= await profile_image.read()
        cloud_image_path = await upload_image_to_cloudinary(n_profile_image, user_stored.firstname, user_stored.lastname)
        if not cloud_image_path:
            raise HTTPException(
                detail='Sorry an error occured when uploading your profile picture',
                status_code=status.HTTP_408_REQUEST_TIMEOUT
            )
        
        user_stored.image_path = cloud_image_path
    
    session.add(user_stored)
    session.commit()

    return JSONResponse({'message': 'successful'}, status_code=status.HTTP_200_OK)
