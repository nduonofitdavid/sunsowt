from fastapi import APIRouter

from app.api.routes import admin, auth, events, operations, payments, users

api_router = APIRouter()
for router in (events.router, auth.router, admin.router, operations.router, users.router, payments.router):
  api_router.include_router(router)
