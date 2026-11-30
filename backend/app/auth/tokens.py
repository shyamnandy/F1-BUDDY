"""Admin access tokens (spec §14): HS256 JWTs signed with JWT_SECRET that expire after one hour.

Decoding accepts HS256 only (no "none", no algorithm switching) and requires exp, iat and sub = "admin".
"""

from __future__ import annotations

import time
from typing import Any

import jwt

ALGORITHM = "HS256"
EXPIRES_IN_S = 3600
SUBJECT = "admin"
MIN_SECRET_LENGTH = 32  # characters; HS256 keys should be at least as long as its 32-byte output


class InvalidToken(Exception):
    """Missing, malformed, wrongly signed, expired, or not an admin token."""


def create_token(secret: str, now: float | None = None) -> tuple[str, int]:
    issued = int(time.time() if now is None else now)
    claims = {"sub": SUBJECT, "iat": issued, "exp": issued + EXPIRES_IN_S}
    return jwt.encode(claims, secret, algorithm=ALGORITHM), EXPIRES_IN_S


def verify_token(token: str, secret: str) -> dict[str, Any]:
    try:
        claims = jwt.decode(token, secret, algorithms=[ALGORITHM], options={"require": ["exp", "iat", "sub"]})
    except jwt.PyJWTError as exc:
        raise InvalidToken(str(exc)) from None
    if claims.get("sub") != SUBJECT:
        raise InvalidToken("not an admin token")
    return claims
