"""FastAPI application (spec §12).

    uvicorn app.main:app --workers 1      (one worker: the AI rate limit is kept in memory)
"""

from __future__ import annotations

import logging
import os
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from psycopg_pool import ConnectionPool

from app.ai.llm_client import GeminiClient, ModelClient
from app.ai.service import AiSettings, OverloadMemory, ip_hasher
from app.auth.admin import auth_settings
from app.auth.limiter import RateLimiter
from app.controllers import admin, ai, analytics, anomalies, auth, health, replay, sessions, settings, telemetry
from app.utils import errors

log = logging.getLogger("app.requests")

LOGIN_ATTEMPTS_PER_MINUTE = 5
FROM_ENV = object()  # ai_client default: a Gemini client when GEMINI_API_KEY is set


def create_app(database_url: str | None = None, cors_origins: list[str] | None = None,
               telemetry_topic: str | None = None, admin_password_hash: str | None = None,
               jwt_secret: str | None = None, ai_settings: AiSettings | None = None,
               ai_client: ModelClient | None | object = FROM_ENV) -> FastAPI:
    """Arguments left as None come from the environment (DATABASE_URL, CORS_ORIGINS, KAFKA_TOPIC_TELEMETRY,
    ADMIN_PASSWORD_HASH, JWT_SECRET, GEMINI_* and AI_*). Without GEMINI_API_KEY the assistant answers only from
    its cache. ai_client=None means no model at all, whatever the environment says (tests)."""
    url = database_url or os.environ.get("DATABASE_URL", "")
    origins = cors_origins if cors_origins is not None else [
        o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # Opens in the background, so the API starts (and /health answers 503) even if the database is down.
        app.state.pool = ConnectionPool(url, min_size=1, max_size=5, open=False, kwargs={"application_name": "f1-api"})
        app.state.pool.open(wait=False)
        try:
            yield
        finally:
            app.state.pool.close()

    app = FastAPI(title="F1 Telemetry Intelligence API", version="0.8.0", lifespan=lifespan)
    app.state.telemetry_topic = telemetry_topic or os.environ.get("KAFKA_TOPIC_TELEMETRY", "f1.telemetry.raw")
    app.state.auth = auth_settings(admin_password_hash, jwt_secret)
    app.state.login_limiter = RateLimiter(limit=LOGIN_ATTEMPTS_PER_MINUTE, window_s=60)
    app.state.client_ip_header = os.environ.get("CLIENT_IP_HEADER", "").strip()  # True-Client-IP on Render
    app.state.ai_settings = ai_settings or AiSettings.from_env()
    if ai_client is FROM_ENV:
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        ai_client = GeminiClient.from_env(key) if key else None
    app.state.ai_client = ai_client
    app.state.ai_ip_limiter = RateLimiter(limit=app.state.ai_settings.per_ip_hourly, window_s=3600)
    app.state.ai_ip_hash = ip_hasher(app.state.auth.jwt_secret or None)
    app.state.ai_overload = OverloadMemory()
    errors.install(app)
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST", "DELETE"],
                       allow_headers=["Authorization", "Content-Type", "X-Request-ID"], expose_headers=["X-Request-ID"])

    @app.middleware("http")
    async def request_log(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        started = time.perf_counter()
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        log.info("%s %s -> %d in %.1f ms [%s]", request.method, request.url.path, response.status_code,
                 (time.perf_counter() - started) * 1000, request_id)
        return response

    for module in (health, sessions, telemetry, replay, analytics, anomalies, auth, admin, ai, settings):
        app.include_router(module.router)
    return app


app = create_app()
