"""GET /health (spec §12).

Runs SELECT 1 (which also keeps Supabase active when pinged by the keep-alive job) and reports the
consumer's and producer's heartbeats. It returns 200 when the API and database work, even if a
worker is degraded (for example, Aiven is powered off), so the host doesn't restart-loop the
service. Only an unreachable database gives 503.
"""

from __future__ import annotations

import logging

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

log = logging.getLogger(__name__)
router = APIRouter()

OFFLINE_AFTER_SECONDS = 30


def _age(seconds) -> float | None:
    return None if seconds is None else round(float(seconds), 1)


@router.get("/health")
def health(request: Request):
    try:
        with request.app.state.pool.connection(timeout=5) as conn:
            conn.execute("SELECT 1")
            consumer = conn.execute(
                "SELECT extract(epoch FROM now() - last_poll), broker_connected FROM consumer_status "
                "ORDER BY last_poll DESC NULLS LAST LIMIT 1").fetchone()
            producer = conn.execute(
                "SELECT extract(epoch FROM now() - last_heartbeat), state FROM producer_status "
                "ORDER BY last_heartbeat DESC LIMIT 1").fetchone()
    except Exception as exc:
        log.warning("health check: database unavailable (%s)", type(exc).__name__)
        return JSONResponse(status_code=503, content={"status": "down", "db": "down"})

    consumer_age = _age(consumer[0]) if consumer else None
    producer_age = _age(producer[0]) if producer else None
    consumer_alive = consumer_age is not None and consumer_age < OFFLINE_AFTER_SECONDS
    producer_alive = producer_age is not None and producer_age < OFFLINE_AFTER_SECONDS
    return {
        "status": "ok" if consumer_alive and producer_alive else "degraded",
        "db": "ok",
        "consumer": {"alive": consumer_alive, "last_poll_age_s": consumer_age,
                     "broker_connected": consumer[1] if consumer else None},
        "producer": {"alive": producer_alive, "last_heartbeat_age_s": producer_age,
                     "state": producer[1] if producer else None},
    }
