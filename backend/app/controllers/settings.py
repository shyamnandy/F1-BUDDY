"""GET /api/settings: the site settings every visitor's page follows (public; the admin changes them)."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.repositories import settings as settings_repo
from app.schemas.settings import SiteSettings

router = APIRouter(prefix="/api", tags=["settings"])


@router.get("/settings", response_model=SiteSettings)
def get_settings(request: Request):
    with request.app.state.pool.connection() as conn:
        return SiteSettings(**settings_repo.get_settings(conn))
