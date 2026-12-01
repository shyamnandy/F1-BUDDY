"""The visitor's IP address, for the per-IP limits on sign-in and AI questions (spec §14, §16).

Locally it is the socket address. On Render every request arrives from Render's proxy, so CLIENT_IP_HEADER names
the header that carries the visitor's address (True-Client-IP, set by the Cloudflare edge in front of Render).
X-Forwarded-For is never trusted: Render appends to whatever the client sent, so its first entry can be forged.
"""

from __future__ import annotations

from fastapi import Request


def client_ip(request: Request) -> str:
    header = getattr(request.app.state, "client_ip_header", "")
    if header:
        value = request.headers.get(header, "").split(",")[0].strip()
        if value:
            return value
    return request.client.host if request.client else "unknown"
