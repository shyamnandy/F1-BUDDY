"""FastAPI application (spec §12). Phase 3 provides /health; Phase 4 adds the data endpoints.

    uvicorn app.main:app --workers 1      (one worker: the AI rate limit is kept in memory)
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from psycopg_pool import ConnectionPool

from app.controllers import health


def create_app(database_url: str | None = None) -> FastAPI:
    url = database_url or os.environ.get("DATABASE_URL", "")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # Opens in the background, so the API starts (and /health answers 503) even if the database is down.
        app.state.pool = ConnectionPool(url, min_size=1, max_size=5, open=False,
                                        kwargs={"application_name": "f1-api"})
        app.state.pool.open(wait=False)
        try:
            yield
        finally:
            app.state.pool.close()

    app = FastAPI(title="F1 Telemetry Intelligence API", version="0.3.0", lifespan=lifespan)
    app.include_router(health.router)
    return app


app = create_app()
