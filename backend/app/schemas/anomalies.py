"""Request and response models for anomalies, detection runs and admin sign-in (spec §10, §12, §14)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class DetectionRun(BaseModel):
    detection_run_id: uuid.UUID
    status: str  # RUNNING, COMPLETED or FAILED
    method_version: str
    started_at: datetime
    finished_at: datetime | None
    error: str | None
    summary: dict[str, Any]  # drivers and laps analysed, skipped drivers and why, counts by type and severity


class Anomaly(BaseModel):
    anomaly_id: uuid.UUID
    detection_run_id: uuid.UUID
    driver_number: int
    acronym: str | None
    lap_number: int | None
    start_date: datetime | None
    end_date: datetime | None
    start_distance_m: float | None
    end_distance_m: float | None
    anomaly_type: str
    observed_value: float | None
    baseline_value: float | None
    robust_z: float | None
    severity: str
    method: str
    method_version: str
    context: dict[str, Any]
    explanation: str


class AnomalyList(BaseModel):
    session_key: int
    method_version: str
    latest_run: DetectionRun | None = Field(description="The most recent run in any state")
    last_completed_run: DetectionRun | None = Field(description="The run whose results are listed")
    total: int
    limit: int
    offset: int
    items: list[Anomaly] = Field(description="Without context.segment; GET /api/anomalies/{id} has it")


class DetectionRequest(BaseModel):
    session_key: int


class DetectionStarted(BaseModel):
    detection_run_id: uuid.UUID
    session_key: int
    status: str


class LoginRequest(BaseModel):
    password: str = Field(min_length=1, max_length=1024)


class AccessToken(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
