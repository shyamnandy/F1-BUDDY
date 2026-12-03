"""Request and response models for POST /api/ai/query (spec §11.6)."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator

MAX_QUESTION = 500

Persona = Literal["fan", "engineer"]
CardId = Literal["takeaways", "result", "race_story", "running_order", "positions", "gaps", "highlights",
                 "tyre_strategy", "teammates", "sectors", "speed_trace", "kpis", "pace", "strongest_anomalies",
                 "data_trust", "driver_summary", "lap_times", "driver_laps", "driver_stints", "lap_analysis",
                 "comparison", "comparison_delta", "comparison_traces", "comparison_segments",
                 "comparison_corners", "anomaly_list", "anomaly_detail", "replay_status", "telemetry"]
Page = Literal["overview", "driver", "compare", "anomalies", "replay", "assistant"]


class HistoryTurn(BaseModel):
    """An earlier question and answer of this conversation: context for a follow-up, never evidence."""

    question: str = Field(min_length=1, max_length=MAX_QUESTION)
    answer: str = Field(min_length=1, max_length=4000)
    # The live cutoff the answer was given at; omitted means the full race. A live question only gets earlier turns
    # given at its own lap or before, so a later lap (or the result) never reaches the model through the history.
    cutoff_lap: int | None = Field(None, ge=1, le=200)

    @field_validator("question")
    @classmethod
    def _not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("the question is empty")
        return value.strip()


class AiQuery(BaseModel):
    session_key: int
    question: str = Field(min_length=1, max_length=MAX_QUESTION)
    drivers: list[int] = Field(default_factory=list, max_length=5)
    laps: list[int] = Field(default_factory=list, max_length=10)
    persona: Persona = "fan"
    page: Page | None = None
    at_lap: int | None = Field(None, ge=1, le=200)
    history: list[HistoryTurn] = Field(default_factory=list, max_length=2)
    card: CardId | None = None
    # Live mode: the race so far ends at this lap; the assistant knows nothing later. Omitted: the full race.
    cutoff_lap: int | None = Field(None, ge=1, le=200)

    @field_validator("question")
    @classmethod
    def _not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("the question is empty")
        return value.strip()


class ToolCall(BaseModel):
    name: str
    arguments: dict[str, Any]
    result: dict[str, Any]
    duration_ms: int
    is_error: bool


class Grounding(BaseModel):
    verified: bool
    unverified_numbers: list[str]
    checked: int | None = None  # how many numbers in the answer were looked up; None for answers logged before this


class TimelineStep(BaseModel):
    step: Literal["context", "model", "tools", "grounding", "regenerate", "switch", "wait"]
    at_ms: int
    ms: int
    detail: dict[str, Any] = Field(default_factory=dict)


class Trace(BaseModel):
    """How an answer was made, for "Behind this answer"."""

    timeline: list[TimelineStep]
    context: str | None = None
    follow_ups: int = 0
    card: str | None = None
    run_ms: int | None = None


class AiAnswer(BaseModel):
    answer_markdown: str | None
    message: str | None = Field(description="Shown instead of an answer when the model gave none")
    intent: str
    tool_calls: list[ToolCall]
    evidence: list[dict[str, Any]]
    limitations: list[str]
    grounding: Grounding
    usage: dict[str, int]
    model: str | None
    fallback_used: bool
    cached: bool
    cached_at: datetime | None
    persona: str
    latency_ms: int = Field(description="This request's wall time, a cache hit included")
    trace: Trace | None


class ToolCallBrief(BaseModel):
    """A tool call without its (large) result."""

    name: str
    arguments: dict[str, Any]
    duration_ms: int
    is_error: bool
    data_used: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None


class SavedAnswer(BaseModel):
    answer_markdown: str
    answered_at: datetime
    model: str | None
    limitations: list[str]
    tool_calls: list[ToolCallBrief]
    grounding: Grounding
    usage: dict[str, int]
    fallback_used: bool
    trace: Trace | None


class ExampleItem(BaseModel):
    segment: str
    question: str
    saved: SavedAnswer | None


class AiExamples(BaseModel):
    session_key: int
    persona: Persona
    items: list[ExampleItem]
