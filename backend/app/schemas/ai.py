"""Request and response models for POST /api/ai/query (spec §11.6)."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, field_validator

MAX_QUESTION = 500


class AiQuery(BaseModel):
    session_key: int
    question: str = Field(min_length=1, max_length=MAX_QUESTION)
    drivers: list[int] = Field(default_factory=list, max_length=5)
    laps: list[int] = Field(default_factory=list, max_length=10)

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
