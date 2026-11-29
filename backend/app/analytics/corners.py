"""Turn numbers for braking zones (spec §9.4, verification notes §9).

Circuit data comes from the URL in OpenF1's meetings endpoint (circuit_info_url, MultiViewer). It lists
each corner's distance along the lap in decimetres. Checked on the MVP session: over 60 laps, all 540
braking-zone speed minima fell within 50 m of a listed corner (median offsets -4 to +15 m).

    python -m app.analytics.corners --session 11377      (needs DATABASE_URL; fetches over the internet)
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
import urllib.request
from dataclasses import dataclass, replace
from typing import Any

MATCH_M = 50.0  # a zone's speed minimum within this of a corner takes its number
AMBIGUOUS_M = 15.0  # two corners within this of being equally close are both named
OPENF1 = "https://api.openf1.org/v1/"
SOURCE_NOTE = ("Turn numbers come from third-party circuit data (MultiViewer, linked from OpenF1), "
               f"matched to braking zones within {MATCH_M:.0f} m.")


@dataclass(frozen=True)
class Corner:
    number: int
    letter: str
    distance_m: float


def parse_circuit(data: dict[str, Any]) -> tuple[float, list[Corner]]:
    """(outline length in m, corners). Coordinates and corner lengths are in decimetres."""
    xs, ys = data["x"], data["y"]
    perimeter = sum(math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]) for i in range(len(xs)))  # i = 0 closes the loop
    corners = [Corner(int(c["number"]), c.get("letter") or "", float(c["length"]) / 10) for c in data["corners"]]
    return perimeter / 10, sorted(corners, key=lambda c: c.distance_m)


def label_zones(zones: list[Any], corners: list[Corner], track_length: float | None, lap_length: float) -> list[Any]:
    """Zones whose speed minimum lies near a corner are labelled "Turn N" (or "Turn N/M" when two are as close)."""
    if not corners or not track_length:
        return list(zones)
    labelled = []
    for zone in zones:
        position = zone.min_m * track_length / lap_length
        ranked = sorted(corners, key=lambda c: abs(c.distance_m - position))
        best = abs(ranked[0].distance_m - position)
        if best > MATCH_M:
            labelled.append(zone)
            continue
        names = [c for c in ranked[:2] if abs(c.distance_m - position) <= MATCH_M
                 and abs(c.distance_m - position) - best < AMBIGUOUS_M]
        label = "Turn " + "/".join(f"{c.number}{c.letter}" for c in sorted(names, key=lambda c: (c.number, c.letter)))
        labelled.append(replace(zone, label=label))
    return labelled


def _fetch_json(url: str) -> Any:
    request = urllib.request.Request(url, headers={"User-Agent": "f1-telemetry-corners/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read())


def load_corners(conn: Any, session_key: int, openf1: str = OPENF1) -> int:
    row = conn.execute("SELECT meeting_key, circuit_key, year FROM sessions WHERE session_key = %s", (session_key,)).fetchone()
    if row is None or None in row:
        raise SystemExit(f"Session {session_key} (with meeting, circuit and year) isn't in the database yet.")
    meeting_key, circuit_key, year = row
    url = _fetch_json(f"{openf1}meetings?meeting_key={meeting_key}")[0]["circuit_info_url"]
    track_length, corners = parse_circuit(_fetch_json(url))
    with conn.transaction():
        conn.execute("DELETE FROM circuit_corners WHERE circuit_key = %s AND year = %s", (circuit_key, year))
        with conn.cursor() as cur:
            cur.executemany("INSERT INTO circuit_corners (circuit_key, year, corner_number, letter, distance_m, "
                            "track_length_m, source) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                            [(circuit_key, year, c.number, c.letter, c.distance_m, track_length, url) for c in corners])
    return len(corners)


def main() -> int:
    import psycopg

    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--session", type=int, required=True)
    args = parser.parse_args()
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        count = load_corners(conn, args.session)
    print(f"Loaded {count} corners for session {args.session}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
