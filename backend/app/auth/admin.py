"""Admin access for the API (spec §14): its settings, and the dependency every admin route requires.

Admin access is off unless both ADMIN_PASSWORD_HASH and JWT_SECRET are set (a JWT_SECRET shorter than
32 characters counts as unset). Admin routes then answer 503 and the public API works as usual.
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Any

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.tokens import MIN_SECRET_LENGTH, InvalidToken, verify_token
from app.utils.errors import ApiError

log = logging.getLogger(__name__)

BEARER = {"WWW-Authenticate": "Bearer"}
_bearer = HTTPBearer(auto_error=False, description="Access token from POST /api/auth/login")


@dataclass(frozen=True)
class AuthSettings:
    password_hash: str
    jwt_secret: str

    @property
    def configured(self) -> bool:
        return bool(self.password_hash and self.jwt_secret)


def auth_settings(password_hash: str | None = None, jwt_secret: str | None = None) -> AuthSettings:
    """From the arguments, or from the environment when they are None."""
    stored = (os.environ.get("ADMIN_PASSWORD_HASH", "") if password_hash is None else password_hash).strip()
    secret = os.environ.get("JWT_SECRET", "") if jwt_secret is None else jwt_secret
    if secret and len(secret) < MIN_SECRET_LENGTH:
        log.error("JWT_SECRET is shorter than %d characters, so admin access is off", MIN_SECRET_LENGTH)
        secret = ""
    settings = AuthSettings(stored, secret)
    if not settings.configured:
        log.warning("admin access is off: ADMIN_PASSWORD_HASH and JWT_SECRET are not both set")
    return settings


def not_configured() -> ApiError:
    return ApiError(503, "admin_not_configured",
                    "Admin access isn't configured on this server (ADMIN_PASSWORD_HASH and JWT_SECRET).")


def require_admin(request: Request,
                  credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict[str, Any]:
    settings: AuthSettings = request.app.state.auth
    if not settings.configured:
        raise not_configured()
    if credentials is None:
        raise ApiError(401, "unauthorized", "Admin access needs a bearer token from POST /api/auth/login.",
                       headers=BEARER)
    try:
        return verify_token(credentials.credentials, settings.jwt_secret)
    except InvalidToken:
        raise ApiError(401, "invalid_token", "The access token is invalid or has expired: sign in again.",
                       headers=BEARER) from None
