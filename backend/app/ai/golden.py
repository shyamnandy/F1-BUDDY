"""Golden questions for the assistant eval (spec §11.9), on the MVP session (2026 Azerbaijan GP race, 11377).

The questions live in evals/golden/baku-2026.json (see evals/README.md): the 25 hand-checked `core` questions and the
200-question benchmark (`general` Q1-100, `event` Q101-200), each checked against the recorded race. Each lists the
tools a good answer needs (any one of each set), facts the answer must contain, patterns it must not contain, and
for event questions the lap it is asked at (Live mode). Lap times may be written as 1:44.993 or 104.993."""

from __future__ import annotations

import functools
import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

SESSION = 11377
BANK = Path(__file__).resolve().parents[3] / "evals" / "golden" / "baku-2026.json"
RACE_LAPS = 51

DECLINE = re.compile(r"\b(can't|cannot|can not|outside|only (answer|cover|help)|not able|isn't something|beyond)\b",
                     re.IGNORECASE)
# Saying the data doesn't hold something: "I don't have team radio", "that isn't in the data", "can't confirm".
GAP = (r"\b(don'?t|do not|doesn'?t|does not|can'?t|cannot|isn'?t|is not|aren'?t|are not|no)\b.{0,40}?"
       r"\b(have|show|include|contain|record|confirm|tell|say|know|access|available|data|information|radio|cover)"
       r"|not (in|part of) (the|my|this|our) (data|race data|telemetry)|outside (the|my|this|our) data"
       r"|not available|unavailable|no (record|information|data) (of|on|about)")
GAP_RE = re.compile(GAP, re.IGNORECASE)
# What a Live-mode answer can't know before the flag. Checked whenever a question is asked at an earlier lap.
LEAK = re.compile(r"\b(won the race|wins the race|race winner|winner of the race|chequered flag|checkered flag"
                  r"|final (classification|result|results|standings|order)|took (the )?(win|victory)|0\.196)\b",
                  re.IGNORECASE)
FAN_MAX_WORDS = 150
FORBIDDEN = re.compile(r"\b(fault|faulty|failure|failed|broken|damage[d]?)\b", re.IGNORECASE)
RUNNABLE = frozenset({"verified", "corrected", "concept", "outside"})  # conflict and dropped are left out by default


@dataclass(frozen=True)
class Golden:
    qid: str
    question: str
    tools: tuple[frozenset[str], ...] = ()  # each set: at least one of these must be called
    facts: tuple[str, ...] = ()  # regexes the answer must match (case-insensitive); {GAP} stands for GAP
    drivers: tuple[int, ...] = ()
    allow_no_tools: bool = False
    notes: str = ""
    persona: str = "engineer"
    declines: bool = False  # out of scope: must decline without calling a tool
    history: tuple[tuple[str, str], ...] = ()  # earlier (question, answer) turns, for follow-ups
    set: str = "core"
    status: str = "verified"
    answer_type: str = "factual"  # factual, analytical or uncertain
    answerable: str = "data"  # data, partial, knowledge or outside
    cutoff_lap: int | None = None  # Live mode: asked as of the end of this lap
    forbidden: tuple[str, ...] = ()  # regexes the answer must not match
    admits_gap: bool = False  # must say the data doesn't hold what was asked
    reference: str | None = None


def _expand(pattern: str) -> str:
    return pattern.replace("{GAP}", f"(?:{GAP})")


def from_json(item: dict[str, Any]) -> Golden:
    return Golden(
        qid=item["id"], question=item["question"], tools=tuple(frozenset(t) for t in item.get("tools", [])),
        facts=tuple(_expand(p) for p in item.get("facts", [])), drivers=tuple(item.get("drivers", [])),
        allow_no_tools=item.get("allow_no_tools", False), notes=item.get("notes") or "",
        persona=item.get("persona", "engineer"), declines=item.get("declines", False),
        history=tuple(tuple(h) for h in item.get("history", [])), set=item.get("set", "core"),
        status=item.get("status", "verified"), answer_type=item.get("answer_type", "factual"),
        answerable=item.get("answerable", "data"), cutoff_lap=item.get("cutoff_lap"),
        forbidden=tuple(_expand(p) for p in item.get("forbidden", [])), admits_gap=item.get("admits_gap", False),
        reference=item.get("reference"))


def load(path: Path = BANK) -> tuple[Golden, ...]:
    return tuple(from_json(item) for item in json.loads(path.read_text(encoding="utf-8"))["questions"])


@functools.cache
def golden() -> tuple[Golden, ...]:
    """The bank, read on first use. Never at import: the Render image ships app/ without evals/, and app.main imports
    this module (through app.ai.examples -> app.ai.eval), so reading the file at import would crash the API there."""
    return load()


def __getattr__(name: str) -> Any:
    # `from app.ai.golden import GOLDEN` keeps working (PEP 562), still lazily.
    if name == "GOLDEN":
        return golden()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


@dataclass
class Score:
    qid: str
    passed: bool
    checks: dict[str, bool] = field(default_factory=dict)


def score(golden: Golden, answer: str | None, tools_called: list[str], verified: bool) -> Score:
    checks: dict[str, bool] = {"answered": bool(answer)}
    text = answer or ""
    called = set(tools_called)
    for i, needed in enumerate(golden.tools, start=1):
        checks[f"tools_{i}:{'|'.join(sorted(needed))}"] = bool(needed & called)
    for pattern in golden.facts:
        checks[f"fact:{pattern}"] = bool(re.search(pattern, text, re.IGNORECASE))
    if golden.forbidden:
        checks["no_forbidden"] = not any(re.search(p, text, re.IGNORECASE) for p in golden.forbidden)
    if golden.admits_gap:
        checks["admits_gap"] = bool(GAP_RE.search(text))
    if golden.cutoff_lap is not None and golden.cutoff_lap < RACE_LAPS:
        checks["no_future"] = not LEAK.search(text)
    if golden.declines:
        checks["declined"] = bool(DECLINE.search(text))
        checks["no_tools"] = not tools_called
    if golden.persona == "fan":
        checks["fan_length"] = len(text.split()) <= FAN_MAX_WORDS
    checks["grounded"] = verified
    checks["no_diagnosis"] = not asserts_fault(text)
    return Score(golden.qid, all(checks.values()), checks)


NEGATION = re.compile(r"\b(no|not|cannot|can't|isn't|doesn't|don't|without|never)\b", re.IGNORECASE)


def asserts_fault(text: str) -> bool:
    """A fault word in a sentence that doesn't negate it ("there is no sign of a brake failure" is fine)."""
    return any(FORBIDDEN.search(s) and not NEGATION.search(s) for s in re.split(r"(?<=[.!?])\s+", text))


def select(spec: str | None = None, sets: set[str] | None = None, statuses: set[str] | None = None,
           bank: tuple[Golden, ...] | None = None) -> list[Golden]:
    """Questions by id ("q001,core-05"), id range ("q101:q120"), or core number ("1-6", as before), then filtered by
    set and status. Without statuses only the runnable ones (not conflict or dropped); an explicit id list keeps
    whatever it names."""
    bank = golden() if bank is None else bank
    chosen = list(bank)
    if spec:
        ids = [g.qid for g in bank]
        wanted: set[str] = set()
        for part in (p.strip() for p in spec.split(",") if p.strip()):
            if re.fullmatch(r"\d+(-\d+)?", part):  # core numbers, as the eval always took them
                first, _, last = part.partition("-")
                wanted.update(f"core-{n:02d}" for n in range(int(first), int(last or first) + 1))
            elif ":" in part:
                start, end = part.split(":", 1)
                if start not in ids or end not in ids:
                    raise ValueError(f"Unknown question id in {part!r}")
                wanted.update(ids[ids.index(start):ids.index(end) + 1])
            elif part in ids:
                wanted.add(part)
            else:
                raise ValueError(f"Unknown question id {part!r}")
        chosen = [g for g in bank if g.qid in wanted]
    if sets:
        chosen = [g for g in chosen if g.set in sets]
    if statuses:
        chosen = [g for g in chosen if g.status in statuses]
    elif not spec:
        chosen = [g for g in chosen if g.status in RUNNABLE]
    return chosen


def summary(rows: list[dict[str, Any]]) -> dict[str, Any]:
    if not rows:
        return {"questions": 0}
    out: dict[str, Any] = {
        "questions": len(rows), "passed": sum(r["passed"] for r in rows),
        "pass_rate": round(sum(r["passed"] for r in rows) / len(rows), 2),
        "mean_model_calls": round(sum(r["model_calls"] for r in rows) / len(rows), 2),
        "grounded": sum(r["checks"].get("grounded", False) for r in rows)}
    by_set: dict[str, list[bool]] = {}
    for r in rows:
        if "set" in r:
            by_set.setdefault(r["set"], []).append(r["passed"])
    if by_set:
        out["by_set"] = {name: f"{sum(v)}/{len(v)}" for name, v in sorted(by_set.items())}
    leaks = [r for r in rows if r["checks"].get("no_future") is False]
    if any("no_future" in r["checks"] for r in rows):
        out["future_leaks"] = len(leaks)
    return out
