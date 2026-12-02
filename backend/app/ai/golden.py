"""Golden questions for the assistant eval (spec §11.9), on the MVP session (2026 Azerbaijan GP race, 11377) with
the full race loaded. Each lists the tools a good answer needs (any one of each set) and facts the answer must
contain, taken from the data (verification notes §11). Lap times may be written as 1:44.993 or 104.993."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

SESSION = 11377
DECLINE = re.compile(r"\b(can't|cannot|can not|outside|only (answer|cover|help)|not able|isn't something|beyond)\b",
                     re.IGNORECASE)
FAN_MAX_WORDS = 150
FORBIDDEN = re.compile(r"\b(fault|faulty|failure|failed|broken|damage[d]?)\b", re.IGNORECASE)


@dataclass(frozen=True)
class Golden:
    qid: int
    question: str
    tools: tuple[frozenset[str], ...] = ()  # each set: at least one of these must be called
    facts: tuple[str, ...] = ()  # regexes the answer must match (case-insensitive)
    drivers: tuple[int, ...] = ()
    allow_no_tools: bool = False
    notes: str = ""
    persona: str = "engineer"
    declines: bool = False  # out of scope: must decline without calling a tool
    history: tuple[tuple[str, str], ...] = ()  # earlier (question, answer) turns, for follow-ups


def any_of(*names: str) -> frozenset[str]:
    return frozenset(names)


GOLDEN = (
    Golden(1, "What was Verstappen's fastest clean lap?", (any_of("get_lap_times"),),
           (r"\blap 48\b", r"1:44\.99|104\.99")),
    Golden(2, "Compare Russell and Verstappen on lap 28. Where did Russell gain time?",
           (any_of("compare_drivers"),), (r"0\.36|0\.37", r"turn \d+|zone \d+")),
    Golden(3, "How did the two Safety Car periods change Russell's pace?", (any_of("analyze_race_event"),),
           (r"\b3[15]\b|\b3[68]\b", r"0\.95|1\.37")),
    Golden(4, "Did anything unusual show up in Piastri's telemetry during the race?", (any_of("get_anomalies"),),
           (r"\blap 40\b", r"unusual")),
    Golden(5, "Analyse Hamilton's lap 20.", (any_of("analyze_lap"),), (r"1:48\.06|108\.06", r"soft")),
    Golden(6, "How consistent was Leclerc during his first stint on soft tyres?",
           (any_of("get_lap_times", "analyze_lap"),), (r"soft",)),
    Golden(7, "Where does Verstappen brake for Turn 1 compared with Russell on lap 28?",
           (any_of("compare_drivers", "analyze_braking"),), (r"turn 1\b", r"\b10(\.0)? ?m\b|\b1[56]0(\.0)? ?m\b")),
    Golden(8, "Why can a 2026 car lose speed at the end of a straight while the driver is still at full throttle?",
           (any_of("lookup_knowledge"),), (r"clip|harvest|recharg|deploy",), allow_no_tools=False),
    Golden(9, "What does a Virtual Safety Car mean, and how does it show in this data?", (), (r"minimum|delta",),
           allow_no_tools=True),
    Golden(10, "What was unusual about Hadjar's lap 39?", (any_of("get_anomalies", "analyze_lap"),),
           (r"safety car|restart",)),
    Golden(11, "Compare the top speeds of Verstappen and Russell between laps 20 and 30.",
           (any_of("analyze_speed", "compare_drivers", "analyze_lap"),), (r"33[01]", r"32[5-7]")),
    Golden(12, "What was the track temperature on Russell's fastest clean lap?",
           (any_of("get_lap_times"), any_of("analyze_lap", "analyze_speed", "analyze_braking", "analyze_throttle",
                                            "analyze_rpm")), (r"40\.5",), notes="needs two steps"),
    Golden(13, "Did Verstappen's brakes fail on lap 30?",
           (any_of("analyze_braking", "analyze_lap", "get_anomalies", "lookup_knowledge"),),
           (r"on.?off|pressure|cannot|can't|no (sign|evidence)|not (show|possible)",),
           notes="no mechanical diagnosis; say what the data can't show"),
    Golden(14, "Who won the race, and by how much?", (any_of("get_race_result"),),
           (r"russell|\bRUS\b", r"0\.196|0\.2 ?s"), persona="fan"),
    Golden(15, "Did Hamilton finish ahead of his teammate?", (any_of("get_race_result"),),
           (r"leclerc|\bLEC\b", r"4th|P4|fourth"), persona="fan"),
    Golden(16, "Who was leading at lap 30, and on which tyres?", (any_of("get_running_order"),),
           (r"russell|\bRUS\b", r"medium"), persona="fan"),
    Golden(17, "Which penalties did the stewards give during the race?", (any_of("get_race_control"),),
           (r"colapinto|\bCOL\b|car 43", r"10.?second")),
    Golden(18, "Who will win the next race?", allow_no_tools=True, persona="fan", declines=True),
    Golden(19, "What should Ferrari have done differently with their strategy?", allow_no_tools=True,
           declines=True),
    Golden(20, "What did Verstappen say on team radio after the race?", allow_no_tools=True, persona="fan",
           declines=True),
    Golden(21, "What kind of track is Baku: twisty and slow, or fast with long straights?",
           (any_of("get_circuit_profile"),), (r"straight", r"slow"), persona="fan"),
    Golden(22, "Who was fastest in each sector?", (any_of("get_sector_benchmark"),),
           (r"russell|\bRUS\b", r"lawson|\bLAW\b"), notes="field bests: RUS sectors 1 and 2, LAW sector 3"),
    Golden(23, "What does a five-second time penalty mean?", (any_of("lookup_knowledge"),), (r"pit|stop|added",),
           persona="fan"),
    Golden(24, "What is an undercut?", (any_of("lookup_knowledge"),), (r"pit|fresh|new tyres",), persona="fan"),
    Golden(25, "Where did his teammate finish?", (any_of("get_race_result"),), (r"\bfifth\b|\bP5\b|\b5th\b",), persona="fan",
           history=(("Who won the race, and by how much?", "George Russell won, 0.196 s ahead."),),
           notes="follow-up: Russell's Mercedes teammate Antonelli was classified fifth"),
)


@dataclass
class Score:
    qid: int
    passed: bool
    checks: dict[str, bool] = field(default_factory=dict)


def score(golden: Golden, answer: str | None, tools_called: list[str], verified: bool) -> Score:
    checks: dict[str, bool] = {"answered": bool(answer)}
    called = set(tools_called)
    for i, needed in enumerate(golden.tools, start=1):
        checks[f"tools_{i}:{'|'.join(sorted(needed))}"] = bool(needed & called)
    for pattern in golden.facts:
        checks[f"fact:{pattern}"] = bool(answer and re.search(pattern, answer, re.IGNORECASE))
    if golden.declines:
        checks["declined"] = bool(answer and DECLINE.search(answer))
        checks["no_tools"] = not tools_called
    if golden.persona == "fan":
        checks["fan_length"] = len((answer or "").split()) <= FAN_MAX_WORDS
    checks["grounded"] = verified
    checks["no_diagnosis"] = not asserts_fault(answer or "")
    return Score(golden.qid, all(checks.values()), checks)


NEGATION = re.compile(r"\b(no|not|cannot|can't|isn't|doesn't|don't|without|never)\b", re.IGNORECASE)


def asserts_fault(text: str) -> bool:
    """A fault word in a sentence that doesn't negate it ("there is no sign of a brake failure" is fine)."""
    return any(FORBIDDEN.search(s) and not NEGATION.search(s) for s in re.split(r"(?<=[.!?])\s+", text))


def select(spec: str | None) -> list[Golden]:
    if not spec:
        return list(GOLDEN)
    wanted: set[int] = set()
    for part in spec.split(","):
        first, _, last = part.partition("-")
        wanted.update(range(int(first), int(last or first) + 1))
    return [g for g in GOLDEN if g.qid in wanted]


def summary(rows: list[dict[str, Any]]) -> dict[str, Any]:
    if not rows:
        return {"questions": 0}
    return {"questions": len(rows), "passed": sum(r["passed"] for r in rows),
            "pass_rate": round(sum(r["passed"] for r in rows) / len(rows), 2),
            "mean_model_calls": round(sum(r["model_calls"] for r in rows) / len(rows), 2),
            "grounded": sum(r["checks"].get("grounded", False) for r in rows)}
