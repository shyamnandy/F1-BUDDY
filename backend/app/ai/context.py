"""Session context for the AI assistant (spec §11.3): what the model is told about the session, and how driver
references ("VER", "Verstappen", "3", "car 3") resolve through the session's roster."""

from __future__ import annotations

import re
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.analytics.laps import LapClass
from app.analytics.race_periods import RacePeriod
from app.repositories import reads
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

    @property
    def session_key(self) -> int:
        return self.session["session_key"]

    @property
    def lap_count(self) -> int:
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


CACHE_TTL_S = 600.0
CACHE_SESSIONS = 3
_cache: dict[int, tuple[tuple, float, AiContext]] = {}
_cache_lock = threading.Lock()


def _fingerprint(conn: psycopg.Connection, session_key: int) -> tuple:
    """Row counts that change whenever a replay adds data (laps, stops, race control, the classification)."""
    return tuple(conn.execute(
        "SELECT (SELECT count(*) FROM laps WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM pit_stops WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM race_control_messages WHERE session_key = %(s)s), "
        "(SELECT count(*) FROM session_results WHERE session_key = %(s)s)", {"s": session_key}).fetchone())


def cached_context(conn: psycopg.Connection, session_key: int, clock=time.monotonic) -> tuple[AiContext | None, bool]:
    """build_context, kept in memory per session: building it joins every lap to the session's telemetry (about
    6 s on Render's 0.1 CPU). Rebuilt when the row counts change (a replay adds data) or after CACHE_TTL_S. In
    memory: the API runs one worker. The context is only read by the tools, never changed. Returns (context, hit)."""
    fingerprint, now = _fingerprint(conn, session_key), clock()
    with _cache_lock:
        entry = _cache.get(session_key)
        if entry is not None and entry[0] == fingerprint and now - entry[1] < CACHE_TTL_S:
            return entry[2], True
    ai = build_context(conn, session_key)
    if ai is not None:
        with _cache_lock:
            _cache[session_key] = (fingerprint, now, ai)
            while len(_cache) > CACHE_SESSIONS:
                _cache.pop(min(_cache, key=lambda k: _cache[k][1]))
    return ai, False


def _viewing(ai: AiContext, page: str | None, at_lap: int | None) -> str | None:
    """The page and race moment the user is looking at (Phase 8 design §5.3, §6), so "this lap" has a meaning."""
    moment = f"looking at the race at lap {at_lap} of {ai.lap_count}" if at_lap is not None else None
    if page is not None:
        where = f"The user is on the {PAGE_NAMES.get(page, page)} page"
        return f"{where}, {moment}." if moment else f"{where}."
    return f"The user is {moment}." if moment else None


def context_block(ai: AiContext, drivers: list[int] | None = None, laps: list[int] | None = None,
                  page: str | None = None, at_lap: int | None = None, card: str | None = None) -> str:
    """The compact session description sent with every question."""
    s = ai.session
    where = ", ".join(x for x in (s.get("circuit_short_name"), s.get("country_name")) if x)
    lines = [f"Session {s['session_key']}: {s.get('year')} {s.get('location') or ''} {s.get('session_name') or ''} "
             f"({where}); {ai.lap_count} laps.".replace("  ", " ")]
    lines.append("Drivers (number acronym name, team): " + "; ".join(
        f"{e.number} {e.acronym} {e.full_name or ''} ({e.team or '?'})" for e in ai.roster))
    if ai.periods:
        lines.append("Race periods: " + "; ".join(
            f"{PERIOD_NAMES.get(p.period_type, p.period_type)} laps {p.start_lap}-{p.end_lap}" for p in ai.periods))
    else:
        lines.append("Race periods: none.")
    clean = sum(1 for c in ai.classes if c.clean)
    lines.append(f"Data: lap times for {len({c.driver_number for c in ai.classes})} drivers; {clean} clean laps "
                 "(lap 1, pit in/out laps, SC/VSC/red-flag laps and laps with incomplete telemetry are not clean).")
    podium = getattr(ai, "podium", None)
    if podium:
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
