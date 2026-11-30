"""POST /api/auth/login (spec §14): the admin password for a one-hour bearer token, 5 attempts a minute per IP."""

from __future__ import annotations

import math

from fastapi import APIRouter, Request

from app.auth.admin import BEARER, AuthSettings, not_configured
from app.auth.passwords import verify_password
from app.auth.tokens import create_token
from app.schemas.anomalies import AccessToken, LoginRequest
from app.utils.errors import ApiError

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=AccessToken)
def login(request: Request, body: LoginRequest):
    settings: AuthSettings = request.app.state.auth
    if not settings.configured:
        raise not_configured()
    client = request.client.host if request.client else "unknown"
    wait = request.app.state.login_limiter.hit(client)
    if wait is not None:
        seconds = max(1, math.ceil(wait))
        raise ApiError(429, "rate_limited", f"Too many sign-in attempts. Try again in {seconds} s.",
                       headers={"Retry-After": str(seconds)})
    if not verify_password(settings.password_hash, body.password):
        raise ApiError(401, "invalid_credentials", "Wrong password.", headers=BEARER)
    access_token, expires_in = create_token(settings.jwt_secret)
    return AccessToken(access_token=access_token, expires_in=expires_in)
