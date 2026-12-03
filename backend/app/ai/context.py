"""Session context for the AI assistant (spec §11.3): what the model is told about the session, and how driver
references ("VER", "Verstappen", "3", "car 3") resolve through the session's roster."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass, field, replace
from datetime import datetime
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.analytics.cutoff import cut_session, lap_end_time
from app.analytics.laps import LapClass, classify_laps
from app.analytics.race_periods import RacePeriod
from app.repositories import reads
from app.services import session_cache
from app.services.analytics_service import SessionContext, classify, load_context

PERIOD_NAMES = {"SC": "Safety Car", "VSC": "Virtual Safety Car", "RED": "red flag"}
PAGE_NAMES = {"overview": "Overview", "driver": "Driver", "compare": "Driver Comparison", "anomalies": "Anomalies",
              "replay": "Replay", "assistant": "Assistant"}
CARDS = {  # card id -> (the card's heading, what it shows), for the "Ask about this" line
    "takeaways": ("Key takeaways", "the few facts that define this race"),
    "result": ("Result", "the official classification: positions, gaps, grid and points"),
    "race_story": ("Race story", "how the race unfolded, phase by phase"),
    "running_order": ("Running order", "the order of the cars on a chosen lap, derived from lap times"),
    "positions": ("Positions", "each driver's position lap by lap, derived from lap times"),
    "gaps": ("Gap to the leader", "each driver's gap to the leader lap by lap"),
    "highlights": ("Highlights", "the moments of the race worth a look: overtakes, pit stops and neutralisations"),
    "tyre_strategy": ("Tyre strategy", "each driver's stints, compounds and pit stops"),
    "teammates": ("Teammate battles", "how each pair of teammates compared on pace and result"),
    "sectors": ("Sector times", "each driver's best sector times and where they were gained or lost"),
    "speed_trace": ("Speed trace", "speed around a lap, for the drivers and lap chosen"),
    "kpis": ("Data at a glance", "how much data backs this analysis: clean laps, race periods, anomalies found and telemetry samples"),
    "pace": ("Race pace", "each driver's best and median clean lap, consistency, rank in the field and laps left out, from lap times"),
    "strongest_anomalies": ("Strongest anomalies", "the highest-severity anomalies the detector found in this race"),
    "data_trust": ("Data trust", "pipeline health, replay progress, consumer lag and failed messages, and where each number comes from"),
    "driver_summary": ("Driver summary", "one driver's result, pace rank, best lap and stints"),
    "lap_times": ("Lap times", "one driver's lap times over the race, clean laps marked, with Safety Car periods"),
    "driver_laps": ("Laps", "one driver's laps with sector times and why each excluded lap was left out"),
    "driver_stints": ("Stints", "one driver's stints: compound, laps, median clean lap and degradation per lap"),
    "lap_analysis": ("Lap analysis", "one lap in detail: speed, throttle and brake over distance, braking zones, gears and speed traps"),
    "comparison": ("Laps compared", "which laps of two drivers are compared, their conditions, the lap and sector deltas"),
    "comparison_delta": ("Delta over the lap", "the time gap between two drivers along the lap distance"),
    "comparison_traces": ("Speed, throttle and brake", "two drivers' speed, throttle and brake traces overlaid along the lap"),
    "comparison_segments": ("Where the time went", "the corners and straights where one driver gained or lost time against the other"),
    "comparison_corners": ("Corner by corner", "braking points, minimum speeds and throttle pick-up of two drivers per braking zone"),
    "anomaly_list": ("Anomalies", "the anomalies the detector found, filtered by driver, lap, type and severity"),
    "anomaly_detail": ("Anomaly", "one anomaly: what was observed against the driver's baseline, where and in what situation"),
    "replay_status": ("Replay status", "the historical replay's progress: producer, run, checkpoint, rows persisted and consumer lag"),
    "telemetry": ("Telemetry", "one driver's speed, RPM, throttle, brake and gear over a lap"),
}
LIMITATIONS = (
    "Car data is sampled at about 3.7 Hz: braking points are resolvable to roughly 20-25 m at high speed.",
    "Brake is on/off only (no pressure). There is no fuel-load data, so pace trends mix fuel burn-off and tyres.",
    "Lap distance comes from integrated speed, not GPS (approximate, rescaled per lap).",
    "Traffic, damage and energy deployment are not in the data. OpenF1 is unofficial and can have gaps.",
    "No DRS in 2026. This is historical replay, not live data.",
)


class DriverRefError(ValueError):
    """A driver reference that matches no driver, or more than one."""


@dataclass(frozen=True)
class RosterEntry:
    number: int
    acronym: str | None
    full_name: str | None
    first_name: str | None
    last_name: str | None
    broadcast_name: str | None
    team: str | None

    def names(self) -> set[str]:
        values = {self.acronym, self.full_name, self.first_name, self.last_name, self.broadcast_name}
        return {_norm(v) for v in values if v}


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def resolve_driver(ref: Any, roster: list[RosterEntry]) -> int:
    """Driver number for a number, "car 3"/"driver 3"/"#3", an acronym, or a first, last, full or broadcast name."""
    text = _norm(str(ref))
    number = re.fullmatch(r"(?:car|driver|no\.?|number|#)?\s*#?(\d{1,2})", text)
    if number:
        n = int(number.group(1))
        if any(e.number == n for e in roster):
            return n
        raise DriverRefError(f"No car number {n} in this session.")
    matches = [e for e in roster if text in e.names()]
    if len(matches) == 1:
        return matches[0].number
    if matches:
        options = ", ".join(f"{e.number} {e.acronym}" for e in matches)
        raise DriverRefError(f"'{ref}' could mean several drivers ({options}); ask the user which one.")
    raise DriverRefError(f"No driver matches '{ref}' in this session; use a car number or acronym from the roster.")


@dataclass
class AiContext:
    session: dict[str, Any]
    analytics: SessionContext
    classes: list[LapClass]
    periods: list[RacePeriod]
    windows: dict[tuple[int, int], tuple[datetime, datetime]]
    roster: list[RosterEntry]
    podium: list[tuple[int, str, str]] = field(default_factory=list)  # (position, acronym, full name)
    total_laps: int | None = None  # the race's length when the context is cut at a lap (live mode)

    @property
    def session_key(self) -> int:
        return self.session["session_key"]

    @property
    def lap_count(self) -> int:
        if self.total_laps is not None:
            return self.total_laps
        return max((lap["lap_number"] for lap in self.analytics.laps), default=0)

    def resolve(self, ref: Any) -> int:
        return resolve_driver(ref, self.roster)

    def acronym(self, number: int) -> str:
        return self.analytics.acronym(number)

    def driver_classes(self, number: int) -> list[LapClass]:
        return [c for c in self.classes if c.driver_number == number]


def build_context(conn: psycopg.Connection, session_key: int) -> AiContext | None:
    analytics = load_context(conn, session_key)
    if analytics is None:
        return None
    cur = conn.cursor(row_factory=dict_row)
    session = cur.execute("SELECT session_key, session_name, session_type, year, location, country_name, "
                          "circuit_short_name, date_start FROM sessions WHERE session_key = %s", (session_key,)).fetchone()
    roster = [RosterEntry(r["driver_number"], r["name_acronym"], r["full_name"], r["first_name"], r["last_name"],
                          r["broadcast_name"], r["team_name"]) for r in cur.execute(
        "SELECT driver_number, name_acronym, full_name, first_name, last_name, broadcast_name, team_name "
        "FROM session_drivers WHERE session_key = %s ORDER BY driver_number", (session_key,))]
    drivers = sorted({e.number for e in roster} | {lap["driver_number"] for lap in analytics.laps})
    classes, periods, windows = classify(conn, analytics, drivers)
    podium = [(r["position"], r["acronym"], _display_name(r["full_name"]))
              for r in reads.session_results(conn, session_key)
              if r["position"] is not None and r["position"] <= 3 and r["status"] == "Finished"]
    return AiContext(session, analytics, classes, periods, windows, roster, podium)


def _display_name(full_name: str | None) -> str:
    """"Max VERSTAPPEN" -> "Max Verstappen"; only the all-capitals surname words change."""
    return " ".join(w.capitalize() if len(w) > 1 and w.isupper() else w for w in (full_name or "").split())


def cached_context(conn: psycopg.Connection, session_key: int, clock=time.monotonic) -> tuple[AiContext | None, bool]:
    """build_context, kept in memory per session: building it joins every lap to the session's telemetry (about
    6 s on Render's 0.1 CPU). Rebuilt when the row counts change or after the cache's TTL (see session_cache).
    The context is only read by the tools, never changed. Returns (context, hit)."""
    return session_cache.cached("context", conn, session_key, lambda: build_context(conn, session_key), clock)


def cut_ai_context(ai: AiContext, up_to_lap: int) -> AiContext:
    """What the assistant may know at the end of lap `up_to_lap` (live demo redesign §7.4): laps, stints, stops and
    messages up to then (cut_session), laps classified again with only that knowledge, race periods that had started
    by the leader's end of lap N (one still running has no end and no end lap, as derive_race_periods gives a period
    in progress), no official podium. lap_count stays the race's length. At or past the last
    lap the context itself is returned."""
    analytics = cut_session(ai.analytics, up_to_lap)
    if analytics is ai.analytics:
        return ai
    end = lap_end_time(ai.analytics, up_to_lap)
    periods = []
    for p in ai.periods:
        started = p.start <= end if end is not None else p.start_lap is not None and p.start_lap <= up_to_lap
        if not started:
            continue
        if p.end is None or p.end_lap is None or p.end_lap > up_to_lap or (end is not None and p.end > end):
            p = replace(p, end=None, end_lap=None)
        periods.append(p)
    known = {(c.driver_number, c.lap_number): c.completeness for c in ai.classes if c.completeness is not None}
    rows = analytics.lap_rows(sorted({l["driver_number"] for l in analytics.laps}))
    pit_in = {(p["driver_number"], p["lap_number"]) for p in analytics.pits}
    return replace(ai, analytics=analytics, classes=classify_laps(rows, pit_in, periods, known), periods=periods,
                   windows={k: w for k, w in ai.windows.items() if k[1] <= up_to_lap}, podium=[],
                   total_laps=ai.lap_count)


def cached_cut_context(conn: psycopg.Connection, ai: AiContext, up_to_lap: int,
                       clock=time.monotonic) -> tuple[AiContext, bool]:
    """cut_ai_context, kept per (session, lap) next to the full context. Returns (context, hit)."""
    return session_cache.cached("context_cut", conn, ai.session_key, lambda: cut_ai_context(ai, up_to_lap), clock,
                                variant=up_to_lap)


def _viewing(ai: AiContext, page: str | None, at_lap: int | None) -> str | None:
    """The page and race moment the user is looking at (Phase 8 design §5.3, §6), so "this lap" has a meaning."""
    moment = f"looking at the race at lap {at_lap} of {ai.lap_count}" if at_lap is not None else None
    if page is not None:
        where = f"The user is on the {PAGE_NAMES.get(page, page)} page"
        return f"{where}, {moment}." if moment else f"{where}."
    return f"The user is {moment}." if moment else None


def _period(p: RacePeriod, cutoff_lap: int | None) -> str:
    name = PERIOD_NAMES.get(p.period_type, p.period_type)
    if cutoff_lap is not None and p.end is None:
        return f"{name} from lap {p.start_lap}, still out at lap {cutoff_lap}"
    return f"{name} laps {p.start_lap}-{p.end_lap}"


def context_block(ai: AiContext, drivers: list[int] | None = None, laps: list[int] | None = None,
                  page: str | None = None, at_lap: int | None = None, card: str | None = None,
                  cutoff_lap: int | None = None) -> str:
    """The compact session description sent with every question. With `cutoff_lap` (live mode; `ai` already cut
    by cut_ai_context) the race is described as still running at that lap."""
    s = ai.session
    where = ", ".join(x for x in (s.get("circuit_short_name"), s.get("country_name")) if x)
    lines = [f"Session {s['session_key']}: {s.get('year')} {s.get('location') or ''} {s.get('session_name') or ''} "
             f"({where}); {ai.lap_count} laps.".replace("  ", " ")]
    lines.append("Drivers (number acronym name, team): " + "; ".join(
        f"{e.number} {e.acronym} {e.full_name or ''} ({e.team or '?'})" for e in ai.roster))
    if ai.periods:
        lines.append("Race periods: " + "; ".join(_period(p, cutoff_lap) for p in ai.periods))
    else:
        lines.append("Race periods: none.")
    clean = sum(1 for c in ai.classes if c.clean)
    lines.append(f"Data: lap times for {len({c.driver_number for c in ai.classes})} drivers; {clean} clean laps "
                 "(lap 1, pit in/out laps, SC/VSC/red-flag laps and laps with incomplete telemetry are not clean).")
    podium = getattr(ai, "podium", None)
    if cutoff_lap is not None:
        total = ai.lap_count
        lines.append(f"This is lap {cutoff_lap} of {total} and the race is still running. You only have data up to "
                     f"the end of lap {cutoff_lap}. Never state or guess what happens later or the final result. "
                     f"Start the answer with 'As of lap {cutoff_lap} of {total}'.")
    elif podium:
        lines.append("Official podium: " + ", ".join(f"{pos} {acr} {name}" for pos, acr, name in podium) + ".")
    if drivers:
        lines.append("The user selected drivers: " + ", ".join(f"{n} {ai.acronym(n)}" for n in drivers) + ".")
    if laps:
        lines.append("The user selected laps: " + ", ".join(str(n) for n in laps) + ".")
    viewing = _viewing(ai, page, at_lap)
    if viewing:
        lines.append(viewing)
    if card in CARDS:
        title, what = CARDS[card]
        lines.append(f'The user pressed "Ask about this" on the {title} card, which shows {what}.')
    lines.append("Known limitations: " + " ".join(LIMITATIONS))
    return "\n".join(lines)
