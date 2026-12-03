"""get_anomalies (stored detection results) and analyze_race_event (SC, VSC and red-flag periods)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.ai.knowledge import DECLARATION as KNOWLEDGE_DECLARATION
from app.ai.knowledge import KnowledgeArgs, lookup_knowledge
from app.ai.tools.base import DriverRef, Tool, ToolEnv, declaration, register, require_lap
from app.analytics.race_events import race_events
from app.anomaly_detection.methods import ANOMALY_TYPES, METHOD_VERSION
from app.repositories import anomalies as repo

MAX_ANOMALIES = 15
DRIVER = {"type": "string", "description": "Car number, acronym or name"}


# ------------------------------------------------------------------ get_anomalies

class AnomalyArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    driver: DriverRef | None = None
    lap: int | None = Field(None, ge=1, le=200)
    types: list[Literal[ANOMALY_TYPES]] = Field(default_factory=list)  # type: ignore[valid-type]


def run_anomalies(args: AnomalyArgs, env: ToolEnv) -> dict:
    ai = env.ai
    number = ai.resolve(args.driver) if args.driver is not None else None
    if args.lap is not None:
        require_lap(env, args.lap)
    with env.pool.connection() as conn:
        latest, completed = repo.runs(conn, ai.session_key, METHOD_VERSION)
        if completed is None:
            state = latest["status"] if latest else "never run"
            return {"detection": None, "items": [], "evidence": {}, "data_used": {"anomalies": 0},
                    "note": f"Anomaly detection has not completed for this session (latest run: {state}), so there "
                            "are no stored anomalies to report.", "limitations": []}
        total, rows = repo.list_anomalies(conn, ai.session_key, METHOD_VERSION, driver_number=number,
                                          lap_number=args.lap, types=list(args.types), severities=[], order="severity",
                                          limit=MAX_ANOMALIES, offset=0, up_to_lap=env.cutoff_lap)
    items = [{"driver_number": a["driver_number"], "acronym": a["name_acronym"], "lap": a["lap_number"],
              "type": a["anomaly_type"], "severity": a["severity"], "observed": a["observed_value"],
              "baseline": a["baseline_value"], "robust_z": a["robust_z"],
              "distance_m": [a["start_distance_m"], a["end_distance_m"]] if a["start_distance_m"] is not None else None,
              "where": a["context"].get("zone") or a["context"].get("where"),
              "race_situation": a["context"].get("race_situation") or [], "explanation": a["explanation"]}
             for a in rows]
    summary = completed["summary"]
    return {"detection": {"finished_at": completed["finished_at"], "method_version": METHOD_VERSION,
                          "drivers_analysed": summary.get("drivers_analysed"),
                          "laps_analysed": summary.get("laps_analysed"), "skipped": summary.get("skipped", [])},
            "total": total, "returned": len(items), "items": items,
            "evidence": {"order": "strongest first (severity, then |robust z|)"},
            "limitations": ["Anomalies are unusual telemetry patterns relative to the driver's own clean laps, "
                            "never confirmed faults.", "Severity bands on robust z are a heuristic."],
            "data_used": {"anomalies": total}}


register(Tool("get_anomalies", AnomalyArgs, declaration(
    "get_anomalies", "Stored anomaly-detection results: unusual lap times, speed deficits, braking-point shifts, RPM "
    "for the gear, throttle patterns, each against the driver's own clean laps. Says if detection hasn't run.",
    {"driver": DRIVER, "lap": {"type": "integer", "minimum": 1},
     "types": {"type": "array", "items": {"type": "string", "enum": list(ANOMALY_TYPES)}}}, []), run_anomalies))


# ------------------------------------------------------------------ analyze_race_event

class RaceEventArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    period_type: Literal["SC", "VSC", "RED"] | None = None
    index: int | None = Field(None, ge=1, description="1 = the first such period")
    drivers: list[DriverRef] = Field(default_factory=list, max_length=5)


def _after(change: float | None) -> dict:
    """Pace after the period against before, named instead of signed (change = after - before)."""
    if change is None:
        return {"after_was": None}
    if abs(change) < 1e-9:
        return {"after_was": "the same", "by_s": 0.0}
    return {"after_was": "faster" if change < 0 else "slower", "by_s": round(abs(change), 3)}


def run_race_event(args: RaceEventArgs, env: ToolEnv) -> dict:
    ai = env.ai
    numbers = [ai.resolve(d) for d in args.drivers]
    events = [e for e in race_events(ai.periods, ai.classes, ai.windows, ai.analytics.pits)
              if args.period_type is None or e["period_type"] == args.period_type]
    if args.index is not None:
        if args.index > len(events):
            raise ValueError(f"There are only {len(events)} such periods in this session.")
        events = [events[args.index - 1]]
    out = []
    for i, e in enumerate(events, start=1):
        drivers = [d for d in e["drivers"] if not numbers or d["driver_number"] in numbers]
        stops = [p for p in e["pit_stops"] if not numbers or p["driver_number"] in numbers]
        out.append({
            "index": i if args.index is None else args.index, "period_type": e["period_type"], "start": e["start"],
            "end": e["end"], "start_lap": e["start_lap"], "end_lap": e["end_lap"],
            "pace": [{"driver_number": d["driver_number"], "acronym": ai.acronym(d["driver_number"]),
                      "median_before_s": d["median_before_s"], "median_after_s": d["median_after_s"],
                      **_after(d["change_s"]), "clean_laps_before": len(d["laps_before"]),
                      "clean_laps_after": len(d["laps_after"])} for d in drivers],
            "pit_stops_during": [{"driver_number": p["driver_number"], "acronym": ai.acronym(p["driver_number"]),
                                  "lap": p["lap_number"], "lane_duration_s": p["lane_duration"],
                                  "is_stop": p["is_stop"]} for p in stops],
            "note": e["note"]})
    if not out:
        return {"events": [], "note": "No such race period in this session.", "evidence": {}, "limitations": [],
                "data_used": {"periods": len(ai.periods)}}
    return {"events": out, "evidence": {"pace": "median clean-lap time before and after each period"},
            "limitations": ["Pace before and after a period uses clean laps only and is confounded by fuel and tyres."],
            "data_used": {"periods": len(ai.periods), "laps": len(ai.classes)}}


register(Tool("analyze_race_event", RaceEventArgs, declaration(
    "analyze_race_event", "Safety Car, VSC and red-flag periods: when they ran, each driver's median clean-lap pace "
    "before and after, and the pit stops made during them.",
    {"period_type": {"type": "string", "enum": ["SC", "VSC", "RED"]},
     "index": {"type": "integer", "minimum": 1, "description": "1 = the first such period"},
     "drivers": {"type": "array", "items": DRIVER, "maxItems": 5}}, []), run_race_event))


# ------------------------------------------------------------------ lookup_knowledge

register(Tool("lookup_knowledge", KnowledgeArgs, KNOWLEDGE_DECLARATION, lambda args, env: lookup_knowledge(args)))
