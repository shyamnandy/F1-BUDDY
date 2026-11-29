"""Task runner for local development (standard library only, works on Windows).

    python scripts/dev.py up          start Kafka (+ topics) and the local Postgres; wait until healthy
    python scripts/dev.py down        stop everything (add --volumes to delete the local database)
    python scripts/dev.py migrate     apply database migrations (local Postgres, or $DATABASE_URL if set)
    python scripts/dev.py test        run producer and backend tests inside Docker
    python scripts/dev.py fixtures    re-record the MVP session's OpenF1 fixtures
    python scripts/dev.py contracts   regenerate contracts/events/*.json from the fixtures

Python services and their tests run inside Docker, as in CI (spec §15).
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COMPOSE = ["docker", "compose", "--project-directory", str(ROOT)]
MVP_FIXTURES = ["--session", "11377", "--drivers", "3,63", "--laps", "28-32"]


def run(args: list[str]) -> int:
    print("+ " + " ".join(args), flush=True)
    return subprocess.run(args, cwd=ROOT).returncode


def up(localdb: bool = True) -> int:
    services = ["kafka"] + (["postgres"] if localdb else [])
    profile = ["--profile", "localdb"] if localdb else []
    code = run(COMPOSE + profile + ["up", "-d", "--wait"] + services)
    if code:
        return code
    # One-shot topic creation; idempotent (--if-not-exists).
    return run(COMPOSE + ["run", "--rm", "kafka-init"])


def down(volumes: bool) -> int:
    return run(COMPOSE + ["--profile", "localdb", "--profile", "tools", "down"] + (["--volumes"] if volumes else []))


def tool(service: str, command: list[str]) -> int:
    return run(COMPOSE + ["--profile", "tools", "run", "--rm", "--build", service] + command)


def migrate() -> int:
    return tool("backend-dev", ["python", "-m", "app.database.migrate"])


def test() -> int:
    code = run(COMPOSE + ["--profile", "localdb", "up", "-d", "--wait", "postgres"])
    if code:
        return code
    results = {
        "producer": tool("producer-dev", ["python", "-m", "pytest", "-p", "no:cacheprovider"]),
        "backend": tool("backend-dev", ["python", "-m", "pytest", "-p", "no:cacheprovider"]),
    }
    for name, result in results.items():
        print(f"{name} tests: {'passed' if result == 0 else 'FAILED'}")
    return max(results.values())


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    p_up = sub.add_parser("up")
    p_up.add_argument("--no-localdb", action="store_true", help="don't start the local Postgres (use Supabase)")
    p_down = sub.add_parser("down")
    p_down.add_argument("--volumes", action="store_true", help="also delete the local database volume")
    for name in ("migrate", "test", "fixtures", "contracts"):
        sub.add_parser(name)
    args = parser.parse_args()

    if args.command == "up":
        return up(localdb=not args.no_localdb)
    if args.command == "down":
        return down(args.volumes)
    if args.command == "migrate":
        return migrate()
    if args.command == "test":
        return test()
    if args.command == "fixtures":
        return run([sys.executable, str(ROOT / "scripts" / "record_fixtures.py")] + MVP_FIXTURES)
    if args.command == "contracts":
        return tool("producer-dev", ["python", "-m", "app.contract_samples"])
    return 1


if __name__ == "__main__":
    sys.exit(main())
