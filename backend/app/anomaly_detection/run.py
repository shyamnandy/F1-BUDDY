"""Runs anomaly detection for one session and prints what it found (spec §10).

    python -m app.anomaly_detection.run --session 11377      (needs DATABASE_URL)

Exit status: 0 completed, 1 the run failed (its error is stored on the run), 2 bad input (no DATABASE_URL
or an unknown session), 3 a run for the session is already in progress.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
import time

from psycopg_pool import ConnectionPool

from app.anomaly_detection.detector import RunActive, execute_run, start_run
from app.anomaly_detection.methods import METHOD_VERSION


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run anomaly detection for a session.")
    parser.add_argument("--session", type=int, required=True, help="OpenF1 session_key")
    args = parser.parse_args(argv)
    url = os.environ.get("DATABASE_URL")
    if not url:
        print("DATABASE_URL is not set.", file=sys.stderr)
        return 2
    started = time.monotonic()
    with ConnectionPool(url, min_size=1, max_size=1, kwargs={"application_name": "f1-anomaly-detection"}) as pool:
        try:
            run_id = start_run(pool, args.session)
        except LookupError as exc:
            print(exc, file=sys.stderr)
            return 2
        except RunActive as exc:
            print(exc, file=sys.stderr)
            return 3
        outcome = execute_run(pool, run_id, args.session)
    print(f"Anomaly detection for session {args.session} (method {METHOD_VERSION}): {outcome.status} "
          f"in {time.monotonic() - started:.1f} s, run {run_id}")
    if outcome.status != "COMPLETED":
        print(f"  error: {outcome.error}")
        return 1
    s = outcome.summary
    print(f"  {s['anomalies']} anomalies in {s['laps_analysed']} clean laps of {s['drivers_analysed']} drivers")
    print("  by type: " + ", ".join(f"{k} {v}" for k, v in s["by_type"].items()))
    print("  by severity: " + ", ".join(f"{k} {v}" for k, v in s["by_severity"].items()))
    for skipped in s["skipped"]:
        print(f"  skipped {skipped['acronym']} ({skipped['driver_number']}): {skipped['reason']}")
    return 0


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(name)s: %(message)s")
    raise SystemExit(main())
