"""GET /api/replay/status (spec §12, §7.4): producer state, checkpoint, persisted progress, consumer health and lag."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.repositories import reads
from app.schemas.api import ReplayStatus

router = APIRouter(prefix="/api/replay", tags=["replay"])

OFFLINE_AFTER_SECONDS = 30


def _age(value) -> float | None:
    return None if value is None else round(float(value), 1)


@router.get("/status", response_model=ReplayStatus)
def replay_status(request: Request):
    with request.app.state.pool.connection() as conn:
        status = reads.replay_status(conn, request.app.state.telemetry_topic)
    producer, consumer = status["producer"] or {}, status["consumer"] or {}
    producer_age, consumer_age = _age(producer.get("age_s")), _age(consumer.get("age_s"))
    return {
        "producer": {"alive": producer_age is not None and producer_age < OFFLINE_AFTER_SECONDS, "age_s": producer_age,
                     "state": producer.get("state"), "active_replay_id": producer.get("active_replay_id")},
        "consumer": {"alive": consumer_age is not None and consumer_age < OFFLINE_AFTER_SECONDS, "age_s": consumer_age,
                     "broker_connected": consumer.get("broker_connected"),
                     "processed_total": consumer.get("processed_total"), "failed_total": consumer.get("failed_total"),
                     "lag": consumer.get("lag") or {}},
        "run": status["run"],
        "checkpoint": status["checkpoint"],
        "progress": status["progress"],
        "replay_clock": status["replay_clock"],
    }
