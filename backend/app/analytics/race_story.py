"""The race as a short list of moments in lap order (Phase 8 slice 2A): start, Safety Car / VSC / red-flag periods,
retirements, penalties, the fastest lap and the finish.

Pure functions over rows already loaded. Official facts (periods, results, penalty messages) are marked "official";
what is worked out from lap times alone (the leader after lap 1, the fastest lap, retirements without a result)
is "derived".
"""

from __future__ import annotations

from typing import Any

from app.analytics import race_state as rs
from app.analytics.race_control import cars_in, message_kind
from app.analytics.race_periods import RacePeriod

KIND_ORDER = ["start", "safety_car", "vsc", "red_flag", "retirement", "penalty", "fastest_lap", "finish"]
PERIOD_KINDS = {"SC": ("safety_car", "Safety Car"), "VSC": ("vsc", "Virtual Safety Car"), "RED": ("red_flag", "Red flag")}


def lap_time_text(seconds: float) -> str:
    """m:ss.sss"""
    ms = round(seconds * 1000)
    return f"{ms // 60000}:{(ms % 60000) / 1000:06.3f}"


def laps_word(n: int) -> str:
    return f"{n} lap" if n == 1 else f"{n} laps"


def _acronym(drivers: dict[int, dict[str, Any]], number: int) -> str:
    return (drivers.get(number) or {}).get("name_acronym") or str(number)


def _moment(lap: int, kind: str, title: str, detail: str, drivers: list[int], provenance: str) -> dict[str, Any]:
    return {"lap": lap, "kind": kind, "title": title, "detail": detail, "drivers": drivers, "provenance": provenance}


def race_story(*, times: dict[int, list[float]], laps: list[dict], periods: list[RacePeriod],
               messages: list[dict], results: list[dict], drivers: dict[int, dict[str, Any]],
               total_laps: int) -> list[dict[str, Any]]:
    def acr(number: int) -> str:
        return _acronym(drivers, number)

    moments: list[dict[str, Any]] = []

    order = rs.running_order(times, [], 1, {}, set()) if total_laps else []
    if order:
        moments.append(_moment(1, "start", "Race start", f"{acr(order[0].driver_number)} leads after lap 1",
                               [order[0].driver_number], "derived"))

    for p in periods:
        if p.start_lap is None or p.period_type not in PERIOD_KINDS:
            continue
        kind, title = PERIOD_KINDS[p.period_type]
        if p.end_lap is None:
            detail = f"From lap {p.start_lap}"
        elif p.end_lap == p.start_lap:
            detail = f"Lap {p.start_lap}"
        else:
            detail = f"Laps {p.start_lap}–{p.end_lap}"
        moments.append(_moment(p.start_lap, kind, title, detail, [], "official"))

    if results:
        for r in results:
            if r["status"] in rs.RETIRED_STATUSES:
                done = len(times.get(r["driver_number"], []))
                moments.append(_moment(min(done + 1, total_laps), "retirement", f"{acr(r['driver_number'])} retires",
                                       f"After {laps_word(done)}", [r["driver_number"]], "official"))
    else:
        for number in sorted(rs.unfinished_laps(laps)):
            done = len(times.get(number, []))
            if done < total_laps:
                moments.append(_moment(done + 1, "retirement", f"{acr(number)} retires", f"After {laps_word(done)}",
                                       [number], "derived"))

    for m in messages:
        if message_kind(m) != "penalties" or m.get("lap_number") is None:
            continue
        named = sorted(cars_in(m))
        if not named:
            continue
        moments.append(_moment(m["lap_number"], "penalty", f"Penalty for {acr(named[0])}", m.get("message") or "",
                               named, "official"))

    fastest = rs.fastest_lap(laps, total_laps) if total_laps else None
    if fastest is not None:
        moments.append(_moment(fastest["lap"], "fastest_lap", f"Fastest lap: {acr(fastest['driver_number'])}",
                               lap_time_text(fastest["time_s"]), [fastest["driver_number"]], "derived"))

    if total_laps:
        winner = next((r for r in results if r["position"] == 1), None)
        if winner is None:
            moments.append(_moment(total_laps, "finish", "Chequered flag", "Official classification not published yet",
                                   [], "official"))
        else:
            second = next((r for r in results if r["position"] == 2), None)
            gap = None if second is None else second.get("gap_to_leader_s")
            if second is not None and gap is not None:
                detail, named = f"By {gap:.3f} s from {acr(second['driver_number'])}", [winner["driver_number"],
                                                                                         second["driver_number"]]
            else:
                detail, named = "Race complete", [winner["driver_number"]]
            moments.append(_moment(total_laps, "finish", f"{acr(winner['driver_number'])} wins", detail, named,
                                   "official"))

    moments.sort(key=lambda m: (m["lap"], KIND_ORDER.index(m["kind"]), min(m["drivers"], default=0)))
    return moments
