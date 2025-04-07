from fastapi import APIRouter

from app.api.routes import login, private, tags, users, utils, works
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(works.router)
api_router.include_router(tags.router)


if settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
