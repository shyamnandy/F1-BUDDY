"""Curated domain knowledge for the AI assistant (spec §11.4a). No vector database: one short Markdown file per
topic, returned whole by the lookup_knowledge tool. Telemetry says what happened; knowledge suggests what it
could mean and what else to check. It is context for a possible explanation, never evidence for a measured
claim, and the files hold no numbers apart from years (exact values come with each tool's result).

Each file starts with a header between --- lines: title, season, last_reviewed, and a list of sources.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import cache
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict

Topic = Literal["tyres", "race_control", "vehicle_dynamics", "weather_and_track", "pit_strategy", "regulations_2026",
                "data_limitations", "classification_and_penalties", "glossary"]
TOPICS: tuple[str, ...] = Topic.__args__
DIRECTORY = Path(__file__).resolve().parent
NOTE = ("Background knowledge: context, not a measurement. Use it only to suggest a possible explanation, "
        "and label it as such.")


@dataclass(frozen=True)
class KnowledgeTopic:
    topic: str
    title: str
    season: str
    last_reviewed: str
    sources: tuple[str, ...]
    text: str


class KnowledgeArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    topic: Topic


DECLARATION = {
    "type": "function",
    "name": "lookup_knowledge",
    "description": ("Background Formula 1 knowledge for interpreting telemetry: what a pattern could mean and what "
                    "else to check. Context only, never evidence. Request it in the same turn as the data tools."),
    "parameters": {"type": "object", "properties": {"topic": {"type": "string", "enum": list(TOPICS)}},
                   "required": ["topic"]},
}


@cache
def load_topic(topic: str) -> KnowledgeTopic:
    raw = (DIRECTORY / f"{topic}.md").read_text(encoding="utf-8")
    _, header, body = raw.split("---", 2)
    fields: dict[str, Any] = {"sources": []}
    for line in header.strip().splitlines():
        if line.startswith("  - "):
            fields["sources"].append(line[4:].strip())
        elif ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            if value.strip():
                fields[key.strip()] = value.strip()
    return KnowledgeTopic(topic, fields["title"], fields["season"], fields["last_reviewed"], tuple(fields["sources"]),
                          body.strip())


def lookup_knowledge(args: KnowledgeArgs) -> dict[str, Any]:
    t = load_topic(args.topic)
    return {"topic": t.topic, "title": t.title, "season": t.season, "last_reviewed": t.last_reviewed,
            "sources": list(t.sources), "note": NOTE, "text": t.text}
