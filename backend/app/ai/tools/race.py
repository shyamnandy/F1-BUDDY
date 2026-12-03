"""get_race_result, get_running_order and get_race_control: who won, the order at a lap, what the stewards did."""

from __future__ import annotations

from dataclasses import asdict
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.ai.tools.base import (LAP_RANGE, DriverRef, Tool, ToolEnv, compact, declaration, lap_range, register,
                               require_lap)
from app.analytics.race_control import cars_in, message_kind
from app.repositories import reads
from app.services.race_state_service import compute_state

DRIVER = {"type": "string", "description": "Car number, acronym or name"}
MAX_MESSAGES = 25
KINDS = ("all", "penalties", "investigations", "track_limits", "flags", "safety_car")


# ------------------------------------------------------------------ get_race_result

class RaceResultArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    drivers: list[DriverRef] = Field(default_factory=list, max_length=22)


def run_result(args: RaceResultArgs, env: ToolEnv) -> dict:
    ai = env.ai
    if env.cutoff_lap is not None:  # live mode: the classification would tell the end of the race
        raise ValueError("The official result is published at the chequered flag; use get_running_order for the "
                         f"order at lap {env.cutoff_lap}.")
    numbers = {ai.resolve(d) for d in args.drivers}
    with env.pool.connection() as conn:
        rows = reads.session_results(conn, ai.session_key)
    evidence = {"source": "official classification (OpenF1 session_result), penalties included"}
    if not rows:
        return {"classification": [], "evidence": evidence, "limitations": [],
                "note": "The official classification isn't in the database for this session.",
                "data_used": {"results": 0}}
    out = []
    for row in rows:
        if numbers and row["driver_number"] not in numbers:
            continue
        entry = {"position": row["position"], "driver_number": row["driver_number"], "acronym": row["acronym"],
                 "team": row["team_name"], "laps": row["laps"], "status": row["status"],
                 "behind_winner_s": row["gap_to_leader_s"], "gap_text": row["gap_to_leader"],
                 "points": row["points"]}
        out.append(compact(entry, tuple(entry), 3))
    return {"classification": out, "evidence": evidence,
            "limitations": ["Gaps are to the winner at the finish; lapped cars show laps down in gap_text."],
            "data_used": {"results": len(rows)}}


register(Tool("get_race_result", RaceResultArgs, declaration(
    "get_race_result", "The official race classification: winner, positions, gaps, retirements, points, with "
    "penalties applied. For who won, who finished where, and who retired.",
    {"drivers": {"type": "array", "items": DRIVER, "maxItems": 22, "description": "Only these drivers"}}, []),
    run_result))


# ------------------------------------------------------------------ get_running_order

class RunningOrderArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lap: int = Field(ge=1, le=200)
    drivers: list[DriverRef] = Field(default_factory=list, max_length=5)


ORDER_KEYS = ("position", "driver_number", "acronym", "laps_completed", "behind_leader_s", "laps_behind",
              "behind_car_ahead_s", "compound", "tyre_age_laps", "stops")


def run_order(args: RunningOrderArgs, env: ToolEnv) -> dict:
    ai = env.ai
    numbers = {ai.resolve(d) for d in args.drivers}
    require_lap(env, args.lap)
    statuses: dict[int, str] = {}
    if env.cutoff_lap is None:  # live mode leaves out the classification; retirements come from the laps run
        with env.pool.connection() as conn:
            statuses = {r["driver_number"]: r["status"] for r in reads.session_results(conn, ai.session_key)}
    state = compute_state(ai.analytics, statuses, lap=args.lap)
    order = []
    for row in state["order"]:
        if numbers and row.driver_number not in numbers:
            continue
        entry = {**asdict(row), "acronym": ai.acronym(row.driver_number)}
        order.append({**compact(entry, ORDER_KEYS, 3), "retired": entry["retired"]})
    fastest = state["fastest_lap"]
    return {"lap": state["lap"], "total_laps": ai.lap_count, "track_status": state["track_status"],
            "order": order,
            "fastest_lap_so_far": None if fastest is None else
            {"acronym": ai.acronym(fastest["driver_number"]), **fastest},
            "evidence": {"source": "derived from summed official lap times"},
            "limitations": ["Derived from lap times: penalties appear only in the official classification "
                            "(get_race_result).", "Gaps are at the end of each car's own lap, not at one instant."],
            "data_used": {"laps": state["total_laps"], "cars": len(state["order"])}}


register(Tool("get_running_order", RunningOrderArgs, declaration(
    "get_running_order", "The running order at the end of a lap: positions, gaps to the leader and the car ahead, "
    "tyre compound and age, stops, retirements, the track status and the fastest lap so far.",
    {"lap": {"type": "integer", "minimum": 1},
     "drivers": {"type": "array", "items": DRIVER, "maxItems": 5, "description": "Only these drivers"}}, ["lap"]),
    run_order))


# ------------------------------------------------------------------ get_race_control

class RaceControlArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal[KINDS] = "all"  # type: ignore[valid-type]
    driver: DriverRef | None = None
    laps: str | None = Field(None, pattern=LAP_RANGE)


def _blue_flag(m: dict) -> bool:
    # By the flag column only: the text also appears in a stewards' penalty "for ignoring blue flags".
    return m.get("flag") == "BLUE"


def run_control(args: RaceControlArgs, env: ToolEnv) -> dict:
    ai = env.ai
    number = ai.resolve(args.driver) if args.driver is not None else None
    bounds = lap_range(args.laps) if args.laps else None
    matches = []
    for m in sorted(ai.analytics.race_control, key=lambda m: m["date"]):
        kind = message_kind(m)
        if args.kind == "all":
            if _blue_flag(m):
                continue
        elif kind != args.kind:
            continue
        if number is not None and number not in cars_in(m):
            continue
        if bounds is not None and (m["lap_number"] is None or not bounds[0] <= m["lap_number"] <= bounds[1]):
            continue
        matches.append({"lap": m["lap_number"], "kind": kind, "message": m["message"]})
    shown = matches[:MAX_MESSAGES]
    return {"total": len(matches), "returned": len(shown), "messages": shown,
            "evidence": {"source": "race control messages, in time order"},
            "limitations": ["Race control doesn't announce retirements: get_race_result has them.",
                            "Decisions taken after the session, such as post-race penalties, may be missing; "
                            "the official classification includes them."],
            "data_used": {"messages": len(ai.analytics.race_control)}}


register(Tool("get_race_control", RaceControlArgs, declaration(
    "get_race_control", "Race control messages: penalties, investigations, track-limit lap deletions, flags and "
    "Safety Car calls, filtered by kind, driver and laps. For what the stewards did and when.",
    {"kind": {"type": "string", "enum": list(KINDS), "description": "all leaves out blue flags"},
     "driver": DRIVER, "laps": {"type": "string", "description": "Lap range such as 25-30"}}, []), run_control))
