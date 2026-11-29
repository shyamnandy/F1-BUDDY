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

from app.controllers import analytics, health, replay, sessions, telemetry
from app.utils import errors

log = logging.getLogger("app.requests")


def create_app(database_url: str | None = None, cors_origins: list[str] | None = None,
               telemetry_topic: str | None = None) -> FastAPI:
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

    app = FastAPI(title="F1 Telemetry Intelligence API", version="0.5.0", lifespan=lifespan)
    app.state.telemetry_topic = telemetry_topic or os.environ.get("KAFKA_TOPIC_TELEMETRY", "f1.telemetry.raw")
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

    for module in (health, sessions, telemetry, replay, analytics):
        app.include_router(module.router)
    return app


app = create_app()
