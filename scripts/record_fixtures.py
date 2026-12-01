"""Record trimmed, real OpenF1 responses as test fixtures.

Small endpoints are saved in full for the session; car_data is saved for a few
drivers over a short lap range. Records are written unchanged, one per line,
so tests see exactly what OpenF1 returns.

Standard library only, so it runs on any machine with Python 3.11+:

    python scripts/record_fixtures.py --session 9507 --drivers 1,4 --laps 21-25

Output goes to fixtures/openf1/<session_key>/ next to a manifest.json that
records every query, the row counts and when they were fetched. Tests read
these files and never call OpenF1.

OpenF1 is an unofficial, community-run source (https://openf1.org). Its free
tier allows 3 requests/s and 30 requests/min; this script stays below that.
OpenF1 treats data as live from 30 min before a session until 30 min after it,
and live data needs a paid account, so run this outside F1 session windows.
"""

from __future__ import annotations

import argparse
import json
import random
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_URL = "https://api.openf1.org/v1/"
SMALL_ENDPOINTS = ("sessions", "drivers", "laps", "stints", "pit", "race_control", "weather", "session_result")
MAX_PER_SECOND = 2
MAX_PER_MINUTE = 25
MAX_ATTEMPTS = 5
USER_AGENT = "f1-telemetry-fixtures/1.0"
REPO_ROOT = Path(__file__).resolve().parent.parent


class SourceUnavailable(RuntimeError):
    """OpenF1 refused the request (401/403), e.g. during a live session window."""


class RateLimiter:
    """Client-side limiter below OpenF1's free limits (2/s and 25/min here)."""

    def __init__(self, per_second: int, per_minute: int) -> None:
        self.min_gap = 1.0 / per_second
        self.per_minute = per_minute
        self.sent: list[float] = []

    def wait(self) -> None:
        while True:
            now = time.monotonic()
            self.sent = [t for t in self.sent if now - t < 60]
            if len(self.sent) >= self.per_minute:
                time.sleep(60 - (now - self.sent[0]) + 0.05)
                continue
            if self.sent and now - self.sent[-1] < self.min_gap:
                time.sleep(self.min_gap - (now - self.sent[-1]))
                continue
            self.sent.append(time.monotonic())
            return


def fetch(limiter: RateLimiter, query: str) -> list[dict]:
    """GET one OpenF1 query with bounded retries. 404 means 'no results'."""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        limiter.wait()
        request = urllib.request.Request(BASE_URL + query, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return json.loads(response.read())
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return []
            if error.code in (401, 403):
                raise SourceUnavailable(
                    f"OpenF1 returned {error.code} for {query}. It may be inside a live "
                    "session window (30 min before to 30 min after a session); try later."
                ) from error
            if error.code == 429 or error.code >= 500:
                retry_after = error.headers.get("Retry-After")
                delay = float(retry_after) if retry_after else min(60.0, 2.0**attempt) + random.random()
                print(f"  HTTP {error.code}; retrying in {delay:.1f}s", file=sys.stderr)
                time.sleep(delay)
                continue
            raise
        except (urllib.error.URLError, TimeoutError) as error:
            delay = min(60.0, 2.0**attempt) + random.random()
            print(f"  {error}; retrying in {delay:.1f}s", file=sys.stderr)
            time.sleep(delay)
    raise RuntimeError(f"Gave up after {MAX_ATTEMPTS} attempts: {query}")


def parse_date(value: str) -> datetime:
    """Parse an OpenF1 timestamp (fractional seconds may be absent) to aware UTC."""
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def query_time(value: datetime) -> str:
    """UTC timestamp for a query string, without '+00:00' (a '+' would decode as a space)."""
    return value.astimezone(timezone.utc).replace(tzinfo=None).isoformat(timespec="microseconds")


def lap_window(laps: list[dict], drivers: list[int], first_lap: int, last_lap: int) -> tuple[datetime, datetime]:
    """Half-open [start, end) covering first_lap..last_lap for every driver given.

    A lap ends where the driver's next lap starts; without a next lap, at
    date_start + lap_duration.
    """
    by_key = {(lap["driver_number"], lap["lap_number"]): lap for lap in laps}
    starts, ends = [], []
    for driver in drivers:
        first = by_key.get((driver, first_lap))
        last = by_key.get((driver, last_lap))
        if not first or not first.get("date_start") or not last or not last.get("date_start"):
            raise SystemExit(f"Driver {driver} has no date_start for lap {first_lap} or {last_lap}.")
        starts.append(parse_date(first["date_start"]))
        following = by_key.get((driver, last_lap + 1))
        if following and following.get("date_start"):
            ends.append(parse_date(following["date_start"]))
        elif last.get("lap_duration") is not None:
            ends.append(parse_date(last["date_start"]) + timedelta(seconds=last["lap_duration"]))
        else:
            raise SystemExit(f"Driver {driver}: cannot find where lap {last_lap} ends.")
    return min(starts), max(ends)


def write_json(path: Path, data: object) -> None:
    """Write a list as one record per line (small files, readable diffs); anything else indented."""
    if isinstance(data, list):
        lines = ",\n".join(json.dumps(row, ensure_ascii=False) for row in data)
        text = f"[\n{lines}\n]\n" if data else "[]\n"
    else:
        text = json.dumps(data, indent=1, ensure_ascii=False) + "\n"
    path.write_text(text, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--session", type=int, required=True, help="OpenF1 session_key")
    parser.add_argument("--drivers", required=True, help="comma-separated driver numbers, e.g. 1,4")
    parser.add_argument("--laps", required=True, help="inclusive lap range for car_data, e.g. 21-25")
    parser.add_argument("--out", type=Path, default=None, help="default: fixtures/openf1/<session_key>/")
    args = parser.parse_args()

    drivers = [int(d) for d in args.drivers.split(",")]
    first_lap, last_lap = (int(n) for n in args.laps.split("-"))
    out_dir = args.out or REPO_ROOT / "fixtures" / "openf1" / str(args.session)
    out_dir.mkdir(parents=True, exist_ok=True)
    limiter = RateLimiter(MAX_PER_SECOND, MAX_PER_MINUTE)
    files: dict[str, dict] = {}

    try:
        responses: dict[str, list[dict]] = {}
        for endpoint in SMALL_ENDPOINTS:
            query = f"{endpoint}?session_key={args.session}"
            responses[endpoint] = fetch(limiter, query)
            write_json(out_dir / f"{endpoint}.json", responses[endpoint])
            files[f"{endpoint}.json"] = {"query": query, "rows": len(responses[endpoint])}
            print(f"{endpoint}: {len(responses[endpoint])} rows")
        if not responses["sessions"]:
            raise SystemExit(f"OpenF1 has no session {args.session}.")

        start, end = lap_window(responses["laps"], drivers, first_lap, last_lap)
        for driver in drivers:
            query = (
                f"car_data?session_key={args.session}&driver_number={driver}"
                f"&date>={query_time(start)}&date<{query_time(end)}"
            )
            rows = fetch(limiter, query)
            name = f"car_data_{driver}.json"
            write_json(out_dir / name, rows)
            files[name] = {"query": query, "rows": len(rows)}
            print(f"car_data driver {driver}: {len(rows)} rows")
    except SourceUnavailable as error:
        print(error, file=sys.stderr)
        return 2

    session = responses["sessions"][0]
    write_json(
        out_dir / "manifest.json",
        {
            "session_key": args.session,
            "session": f"{session.get('year')} {session.get('location')} {session.get('session_name')}",
            "car_data": {
                "drivers": drivers,
                "laps": [first_lap, last_lap],
                "window_start": start.isoformat(),
                "window_end_exclusive": end.isoformat(),
            },
            "files": files,
            "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "source": "OpenF1 (https://openf1.org), an unofficial community-run source; "
            "records saved unchanged, one per line.",
            "regenerate": f"python scripts/record_fixtures.py --session {args.session} "
            f"--drivers {args.drivers} --laps {args.laps}",
        },
    )
    print(f"Wrote {len(files) + 1} files to {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
