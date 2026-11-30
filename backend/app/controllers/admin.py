"""Admin endpoints (spec §12). Every route needs an admin bearer token."""

from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, Request

from app.anomaly_detection.detector import RunActive, execute_run, start_run
from app.auth.admin import require_admin
from app.schemas.anomalies import DetectionRequest, DetectionStarted
from app.utils.errors import ApiError, not_found

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.post("/anomalies/run", status_code=202, response_model=DetectionStarted)
def run_anomaly_detection(request: Request, body: DetectionRequest, background: BackgroundTasks):
    """Starts detection for a session and returns at once; GET /api/anomalies reports the run's progress."""
    pool = request.app.state.pool
    try:
        run_id = start_run(pool, body.session_key)
    except LookupError as exc:
        raise not_found(str(exc)) from None
    except RunActive as exc:
        raise ApiError(409, "detection_running", str(exc)) from None
    background.add_task(execute_run, pool, run_id, body.session_key)  # records COMPLETED or FAILED itself
    return DetectionStarted(detection_run_id=run_id, session_key=body.session_key, status="RUNNING")
