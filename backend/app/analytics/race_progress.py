"""Lap-by-lap race progress for the Fan Overview charts (Phase 8 slice 2A): each car's position and gap per lap,
and its tyre stints as bars.

Pure functions over the same inputs as `race_state.running_order`; positions are derived from summed lap times
(penalties appear in the official classification, not here).
"""

from __future__ import annotations

from app.analytics import race_state as rs


def progress_points(times: dict[int, list[float]], stints: list[dict], statuses: dict[int, str],
                    unfinished: set[int], total_laps: int) -> dict[int, list[dict]]:
    """Per driver, one point per lap 1..total_laps while the car isn't retired at that lap."""
    points: dict[int, list[dict]] = {driver: [] for driver in times}
    for lap in range(1, total_laps + 1):
        for row in rs.running_order(times, stints, lap, statuses, unfinished):
            if row.retired:
                continue
            points[row.driver_number].append({"lap": lap, "position": row.position,
                                              "behind_leader_s": row.behind_leader_s,
                                              "laps_behind": row.laps_behind})
    return points


def stint_bars(stints: list[dict]) -> dict[int, list[dict]]:
    """Per driver, one bar per real set of tyres; a continuation stint (a pit-lane pass without new tyres) merges
    into the previous bar, so every bar after the first is a real stop. `tyre_age_at_start` is the age of the set
    when fitted (0 = new)."""
    bars: dict[int, list[dict]] = {}
    for driver, rows in rs.stints_by_driver(stints).items():
        out: list[dict] = []
        prev = None
        for cur in rows:
            if prev is not None and rs.is_continuation(prev, cur):
                out[-1]["lap_end"] = cur.get("lap_end")
            else:
                out.append({"compound": cur.get("compound"), "lap_start": cur["lap_start"],
                            "lap_end": cur.get("lap_end"),
                            "tyre_age_at_start": cur.get("tyre_age_at_start")})
            prev = cur
        bars[driver] = out
    return bars
