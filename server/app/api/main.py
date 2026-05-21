from fastapi import APIRouter
from api.routes import events, auth, admin, users

api_router = APIRouter()
api_router.include_router(events.router)
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(users.router)
