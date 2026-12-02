"""Producer command schemas (spec §12). StartArgs mirrors the producer's own (producer/app/main.py), minus from/until."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class StartArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session_key: int
    mode: Literal["paced", "backfill"] = "paced"
    speed: float = Field(1.0, gt=0, le=100)
    drivers: list[Annotated[int, Field(ge=0, le=99)]] | None = Field(None, min_length=1)


class ResumeArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    replay_id: uuid.UUID | None = None


class ProducerCommandRequest(BaseModel):
    command: Literal["start", "pause", "resume", "stop"]
    args: dict[str, Any] = {}


class CommandQueued(BaseModel):
    command_id: int
    command: str
    status: str


class ProducerCommand(BaseModel):
    command_id: int
    command: str
    args: dict[str, Any]
    status: Literal["pending", "accepted", "rejected", "expired", "done", "failed"]
    result: dict[str, Any] | None
    error: str | None
    created_at: datetime
    finished_at: datetime | None
