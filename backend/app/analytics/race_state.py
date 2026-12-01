"""The state of a recorded race at a given lap: order, gaps, tyres, stops, track status, fastest lap.

Pure functions over rows from the laps, stints and race_control tables. Dates may be datetimes or ISO strings.
Rules (the unit tests pin each one):
- Lap time: `lap_duration`. If null and the driver's next lap has a `date_start`, the time is
  `next.date_start - date_start`; otherwise the lap wasn't completed. Completed laps run consecutively from lap 1.
- Order at lap N: each car stands at laps_completed = min(N, its completed laps), cumulative_s being the sum of
  those laps rounded to 0.001. Rank by laps completed (more first), then cumulative time, then driver number: a
  classic lap chart, each car at the end of its own lap N.
- Gaps (rounded to 0.001): behind_leader_s is the car's cumulative time minus the leader's after the same number
  of laps; laps_behind counts the laps k > laps_completed (that the leader completed) with leader cumulative(k)
  <= the car's cumulative; behind_car_ahead_s is the difference from the previous row when both have the same
  laps completed and neither is retired, else None. The leader has 0.0, 0 and None.
- Retired: laps_completed < N and either the status is DNF, DNS or DSQ, or there is no status and the car is in
  `unfinished`. A retired row has its three gaps set to None.
- Stops: a stint after the first is a continuation (no stop) when the compound is unchanged and
  tyre_age_at_start == prev.tyre_age_at_start + (prev.lap_end - prev.lap_start + 1). OpenF1 starts a new stint
  when cars drive through the pit lane under a Safety Car (lap 36 of the recorded race); any other new stint is
  a real stop. `stops` at lap N counts real stops whose stint starts on or before laps_completed. Compound and
  tyre age come from the stint covering laps_completed; the age at the end of lap k is
  tyre_age_at_start + (k - lap_start + 1). A stint with no lap_end is open and covers every later lap.
- Track status at a moment: RED, SC or VSC if a period covers it (start <= moment, end None or moment < end);
  otherwise CHEQUERED if a CHEQUERED flag message is at or before it; otherwise GREEN.
- Latest message skips blue flags; of messages sharing a date, the one listed last wins. Fastest lap uses
  `lap_duration` only (no timestamp fallback); ties go to the earlier lap, then the lower car number.
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from app.analytics.race_periods import RacePeriod

RETIRED_STATUSES = {"DNF", "DNS", "DSQ"}
_STATUS_PRIORITY = {"RED": 0, "SC": 1, "VSC": 2}


def _parse(value: Any) -> datetime:
    return value if isinstance(value, datetime) else datetime.fromisoformat(value)


# --- lap data ---------------------------------------------------------------------------------------------

def _laps_by_driver(laps: list[dict]) -> dict[int, dict[int, dict]]:
    by_driver: dict[int, dict[int, dict]] = defaultdict(dict)
    for row in laps:
        by_driver[row["driver_number"]][row["lap_number"]] = row
    return by_driver


def lap_times(laps: list[dict]) -> dict[int, list[float]]:
    """Per driver, the times of its consecutive completed laps from lap 1."""
    result: dict[int, list[float]] = {}
    for driver, rows in _laps_by_driver(laps).items():
        times: list[float] = []
        n = 1
        while n in rows:
            row = rows[n]
            time = row.get("lap_duration")
            if time is None:
                nxt = rows.get(n + 1)
                if nxt is None or nxt.get("date_start") is None or row.get("date_start") is None:
                    break
                time = (_parse(nxt["date_start"]) - _parse(row["date_start"])).total_seconds()
            times.append(float(time))
            n += 1
        result[driver] = times
    return result


def unfinished_laps(laps: list[dict]) -> set[int]:
    """Drivers whose last lap row has no time and no following lap."""
    return {driver for driver, rows in _laps_by_driver(laps).items()
            if rows[max(rows)].get("lap_duration") is None}


def race_start(laps: list[dict]) -> datetime | None:
    starts = [_parse(r["date_start"]) for r in laps if r["lap_number"] == 1 and r.get("date_start") is not None]
    return min(starts) if starts else None


def laps_completed_at(times: dict[int, list[float]], start: datetime, moment: datetime) -> int:
    """The most laps any car had completed by `moment`; a lap ending exactly at `moment` counts."""
    elapsed = round((_parse(moment) - _parse(start)).total_seconds(), 6)
    best = 0
    for driver_times in times.values():
        total, done = 0.0, 0
        for t in driver_times:
            total += t
            if round(total, 6) > elapsed:
                break
            done += 1
        best = max(best, done)
    return best


# --- tyres ------------------------------------------------------------------------------------------------

def _stints_by_driver(stints: list[dict]) -> dict[int, list[dict]]:
    by_driver: dict[int, list[dict]] = defaultdict(list)
    for s in stints:
        by_driver[s["driver_number"]].append(s)
    for rows in by_driver.values():
        rows.sort(key=lambda s: s["stint_number"])
    return by_driver


def _is_continuation(prev: dict, cur: dict) -> bool:
    if cur.get("compound") != prev.get("compound"):
        return False
    prev_age, cur_age = prev.get("tyre_age_at_start"), cur.get("tyre_age_at_start")
    if prev_age is None or cur_age is None or prev.get("lap_end") is None:
        return False
    return cur_age == prev_age + (prev["lap_end"] - prev["lap_start"] + 1)


def real_stops(stints: list[dict]) -> dict[int, list[int]]:
    """Per driver, the first lap of each new set of tyres after the start."""
    return {driver: [cur["lap_start"] for prev, cur in zip(rows, rows[1:]) if not _is_continuation(prev, cur)]
            for driver, rows in _stints_by_driver(stints).items()}


def tyre_on_lap(stints: list[dict], driver: int, lap: int) -> tuple[str | None, int | None]:
    """Compound and tyre age (laps) at the end of `lap`."""
    for s in _stints_by_driver(stints).get(driver, []):
        if s["lap_start"] <= lap and (s.get("lap_end") is None or lap <= s["lap_end"]):
            age = s.get("tyre_age_at_start")
            return s.get("compound"), None if age is None else age + (lap - s["lap_start"] + 1)
    return None, None


# --- order ------------------------------------------------------------------------------------------------

@dataclass(frozen=True)
class OrderRow:
    position: int
    driver_number: int
    laps_completed: int
    cumulative_s: float | None
    behind_leader_s: float | None
    laps_behind: int | None
    behind_car_ahead_s: float | None
    compound: str | None
    tyre_age_laps: int | None
    stops: int
    retired: bool


def running_order(times: dict[int, list[float]], stints: list[dict], lap: int, statuses: dict[int, str],
                  unfinished: set[int]) -> list[OrderRow]:
    standing = []
    for driver, driver_times in times.items():
        done = min(lap, len(driver_times))
        standing.append((driver, done, round(sum(driver_times[:done]), 3)))
    standing.sort(key=lambda r: (-r[1], r[2], r[0]))
    if not standing:
        return []

    stops_by_driver = real_stops(stints)
    leader_times = times[standing[0][0]]
    leader_done = standing[0][1]

    def leader_cum(k: int) -> float:
        return round(sum(leader_times[:k]), 3)

    rows: list[OrderRow] = []
    for index, (driver, done, cum) in enumerate(standing):
        status = statuses.get(driver)
        retired = done < lap and (status in RETIRED_STATUSES if status is not None else driver in unfinished)
        if index == 0:
            behind_leader, laps_behind, ahead = 0.0, 0, None
        elif retired:
            behind_leader = laps_behind = ahead = None
        else:
            behind_leader = round(cum - leader_cum(done), 3)
            laps_behind = sum(1 for k in range(done + 1, leader_done + 1) if leader_cum(k) <= cum)
            prev = rows[-1]
            same = prev.laps_completed == done and not prev.retired
            ahead = round(cum - prev.cumulative_s, 3) if same else None
        compound, age = tyre_on_lap(stints, driver, done) if done else (None, None)
        stops = sum(1 for lap_start in stops_by_driver.get(driver, []) if lap_start <= done)
        rows.append(OrderRow(index + 1, driver, done, cum, behind_leader, laps_behind, ahead, compound, age,
                             stops, retired))
    return rows


def fastest_lap(laps: list[dict], up_to_lap: int) -> dict | None:
    timed = [r for r in laps if r.get("lap_duration") is not None and r["lap_number"] <= up_to_lap]
    if not timed:
        return None
    best = min(timed, key=lambda r: (r["lap_duration"], r["lap_number"], r["driver_number"]))
    return {"driver_number": best["driver_number"], "lap": best["lap_number"], "time_s": best["lap_duration"]}


# --- race control -----------------------------------------------------------------------------------------

def track_status(periods: list[RacePeriod], messages: list[dict], moment: datetime) -> str:
    moment = _parse(moment)
    covering = [p.period_type for p in periods
                if p.period_type in _STATUS_PRIORITY and p.start <= moment and (p.end is None or moment < p.end)]
    if covering:
        return min(covering, key=_STATUS_PRIORITY.__getitem__)
    if any(m.get("flag") == "CHEQUERED" and _parse(m["date"]) <= moment for m in messages):
        return "CHEQUERED"
    return "GREEN"


def latest_message(messages: list[dict], moment: datetime) -> dict | None:
    moment = _parse(moment)
    visible = [m for m in messages if m.get("flag") != "BLUE" and _parse(m["date"]) <= moment]
    # Messages issued together share a date; the one listed last (published last) wins.
    return max(reversed(visible), key=lambda m: _parse(m["date"])) if visible else None
