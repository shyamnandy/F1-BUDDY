"""Admin endpoints (spec §12). Every route needs an admin bearer token."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, BackgroundTasks, Depends, Request
from pydantic import ValidationError

from app.anomaly_detection.detector import RunActive, execute_run, start_run
from app.auth.admin import require_admin
from app.repositories import producer as producer_repo
from app.repositories import settings as settings_repo
from app.schemas.anomalies import DetectionRequest, DetectionStarted
from app.schemas.producer import CommandQueued, ProducerCommand, ProducerCommandRequest, ResumeArgs, StartArgs
from app.schemas.settings import SiteSettings, SiteSettingsUpdate
from app.utils.errors import ApiError, invalid, not_found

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


ARG_MODELS = {"start": StartArgs, "resume": ResumeArgs}


def _command_args(body: ProducerCommandRequest) -> dict[str, Any]:
    """The command's arguments as stored for the producer; pause and stop take none."""
    model = ARG_MODELS.get(body.command)
    if model is None:
        if body.args:
            raise invalid(f"The {body.command} command takes no arguments.", {"args": body.args})
        return {}
    try:
        return model.model_validate(body.args).model_dump(mode="json", exclude_none=True)
    except ValidationError as exc:
        details = [{"field": ".".join(str(part) for part in e["loc"]) or "args", "message": e["msg"]}
                   for e in exc.errors()]
        raise invalid(f"Invalid {body.command} arguments: " + "; ".join(
            f"{d['field']}: {d['message']}" for d in details), details) from None


@router.post("/producer/commands", status_code=202, response_model=CommandQueued)
def queue_producer_command(request: Request, body: ProducerCommandRequest):
    """Queues a command for the producer, which polls producer_commands; GET the command to see its outcome."""
    args = _command_args(body)
    with request.app.state.pool.connection() as conn:
        if not producer_repo.producer_alive(conn):
            raise ApiError(503, "producer_offline", "The producer is offline, so it can't take commands.")
        command_id = producer_repo.insert_command(conn, body.command, args)
    return CommandQueued(command_id=command_id, command=body.command, status="pending")


@router.get("/producer/commands/{command_id}", response_model=ProducerCommand)
def get_producer_command(request: Request, command_id: int):
    with request.app.state.pool.connection() as conn:
        command = producer_repo.get_command(conn, command_id)
    if command is None:
        raise not_found(f"Command {command_id} does not exist.")
    return command


@router.post("/settings", response_model=SiteSettings)
def update_settings(request: Request, body: SiteSettingsUpdate):
    """Changes the site settings (in-page logo, tab icon) for every visitor; the ones left out keep their values.
    GET /api/settings reads them."""
    with request.app.state.pool.connection() as conn:
        return SiteSettings(**settings_repo.update_settings(conn, body.model_dump(exclude_none=True)))
