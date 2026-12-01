"""Task runner for local development (standard library only, works on Windows).

    python scripts/dev.py up          Kafka (+ topics), local Postgres, migrations, producer, consumer and API; waits until healthy
    python scripts/dev.py down        stop everything (add --volumes to delete the local database)
    python scripts/dev.py migrate     apply database migrations (local Postgres, or $DATABASE_URL if set)
    python scripts/dev.py test        run producer and backend tests inside Docker
    python scripts/dev.py command start '{"session_key": 11377, "mode": "backfill", "drivers": [3, 63]}'
                                      queue a producer command (start, pause, resume, stop) in the local database
    python scripts/dev.py backfill --session 11377 [--drivers 3,63] [--from ISO] [--until ISO]
                                      run one replay in the foreground (the producer's `run` mode)
    python scripts/dev.py corners --session 11377
                                      load turn numbers for a session's circuit (fetches circuit data over the internet)
    python scripts/dev.py anomalies --session 11377
                                      run anomaly detection for a session and print what it found
    python scripts/dev.py hash-password
                                      print an Argon2id hash of the admin password, for ADMIN_PASSWORD_HASH
    python scripts/dev.py ai-eval --model gemini-3.8-flash --questions 1-6
                                      run golden questions against the Gemini free tier (uses quota; key from .env)
    python scripts/dev.py ai-examples --session 11377 [--persona fan|engineer]
                                      save an answer for each example question on the fallback model (uses quota; key from .env)
    python scripts/dev.py fixtures    re-record the MVP session's OpenF1 fixtures
    python scripts/dev.py contracts   regenerate contracts/events/*.json from the fixtures

Python services and their tests run inside Docker, as in CI (spec §15).
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COMPOSE = ["docker", "compose", "--project-directory", str(ROOT)]
MVP_FIXTURES = ["--session", "11377", "--drivers", "3,63", "--laps", "28-32"]


def run(args: list[str]) -> int:
    print("+ " + " ".join(args), flush=True)
    return subprocess.run(args, cwd=ROOT).returncode


def infrastructure(localdb: bool = True) -> int:
    """Kafka with its topics, plus the local Postgres; returns once all are healthy."""
    services = ["kafka"] + (["postgres"] if localdb else [])
    profile = ["--profile", "localdb"] if localdb else []
    code = run(COMPOSE + profile + ["up", "-d", "--wait"] + services)
    if code:
        return code
    return run(COMPOSE + ["run", "--rm", "kafka-init"])  # idempotent (--if-not-exists)


def up(localdb: bool = True) -> int:
    for step in (lambda: infrastructure(localdb), migrate,
                 lambda: run(COMPOSE + (["--profile", "localdb"] if localdb else []) + ["up", "-d", "--build", "producer", "consumer", "api"])):
        code = step()
        if code:
            return code
    return 0


def down(volumes: bool) -> int:
    return run(COMPOSE + ["--profile", "localdb", "--profile", "tools", "down"] + (["--volumes"] if volumes else []))


def tool(service: str, command: list[str]) -> int:
    return run(COMPOSE + ["--profile", "tools", "run", "--rm", "--build", service] + command)


def migrate() -> int:
    return tool("backend-dev", ["python", "-m", "app.database.migrate"])


def test() -> int:
    code = infrastructure(localdb=True)
    if code:
        return code
    results = {
        "producer": tool("producer-dev", ["python", "-m", "pytest", "-p", "no:cacheprovider"]),
        "backend": tool("backend-dev", ["python", "-m", "pytest", "-p", "no:cacheprovider"]),
    }
    for name, result in results.items():
        print(f"{name} tests: {'passed' if result == 0 else 'FAILED'}")
    return max(results.values())


def command(name: str, args: str) -> int:
    json.loads(args)  # fail early on malformed JSON
    # psql substitutes :'variables' (safely quoted) only in SQL read from stdin, not in -c strings.
    sql = ("INSERT INTO producer_commands (command, args) VALUES (:'name', (:'args')::jsonb) "
           "RETURNING id, command, args, status;\n")
    cmd = COMPOSE + ["--profile", "localdb", "exec", "-T", "postgres", "psql", "-U", "f1", "-d", "f1",
                     "-v", "ON_ERROR_STOP=1", "-v", f"name={name}", "-v", f"args={args}"]
    print("+ " + " ".join(cmd), flush=True)
    return subprocess.run(cmd, cwd=ROOT, input=sql, text=True).returncode


def env_file_value(name: str) -> str:
    """A value from the repository's .env (as Docker Compose reads it), without exporting the whole file."""
    path = ROOT / ".env"
    if not path.exists():
        return ""
    for line in path.read_text(encoding="utf-8").splitlines():
        key, _, value = line.partition("=")
        if key.strip() == name:
            return value.strip().strip("'\"")
    return ""


def ai_module(module: str, extra: list[str], keyless: tuple[str, ...]) -> int:
    """Run an AI module in backend-dev with the Gemini key from .env; the `keyless` options need no key."""
    key = os.environ.get("GEMINI_API_KEY") or env_file_value("GEMINI_API_KEY")
    if not key and not any(flag in extra for flag in keyless):
        print("Set GEMINI_API_KEY in .env first (see .env.example).", file=sys.stderr)
        return 2
    cmd = COMPOSE + ["--profile", "tools", "run", "--rm", "--build", "-e", "GEMINI_API_KEY", "backend-dev",
                     "python", "-m", module] + extra
    print("+ " + " ".join(cmd), flush=True)  # the key travels in the environment, never on the command line
    return subprocess.run(cmd, cwd=ROOT, env={**os.environ, "GEMINI_API_KEY": key}).returncode


def ai_eval(extra: list[str]) -> int:
    return ai_module("app.ai.eval", extra, ("--list", "--help", "-h"))


def ai_examples(extra: list[str]) -> int:
    return ai_module("app.ai.examples", extra, ("--help", "-h"))


def backfill(extra: list[str]) -> int:
    # Its own producer ID, so a restarting worker never marks this run INTERRUPTED.
    return run(COMPOSE + ["--profile", "localdb", "run", "--rm", "--build", "-e", "PRODUCER_ID=producer-backfill",
                          "producer", "python", "-m", "app.main", "run", "--mode", "backfill"] + extra)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    p_up = sub.add_parser("up")
    p_up.add_argument("--no-localdb", action="store_true", help="don't start the local Postgres (use Supabase)")
    p_down = sub.add_parser("down")
    p_down.add_argument("--volumes", action="store_true", help="also delete the local database volume")
    p_command = sub.add_parser("command")
    p_command.add_argument("name", choices=["start", "pause", "resume", "stop"])
    p_command.add_argument("args", nargs="?", default="{}", help="JSON arguments")
    p_corners = sub.add_parser("corners")
    p_corners.add_argument("--session", required=True)
    p_anomalies = sub.add_parser("anomalies")
    p_anomalies.add_argument("--session", required=True)
    sub.add_parser("hash-password")
    sub.add_parser("ai-eval", help="options pass through: --model ..., --questions ..., --list")
    # add_help=False so `ai-examples --help` reaches the module and prints its own usage.
    sub.add_parser("ai-examples", add_help=False, help="options pass through: --session ..., --persona ..., --model ...")
    p_backfill = sub.add_parser("backfill")
    p_backfill.add_argument("--session", required=True)
    p_backfill.add_argument("--drivers")
    p_backfill.add_argument("--from", dest="since")
    p_backfill.add_argument("--until")
    for name in ("migrate", "test", "fixtures", "contracts"):
        sub.add_parser(name)
    args, passthrough = parser.parse_known_args()
    if passthrough and args.command not in ("ai-eval", "ai-examples"):
        parser.error(f"unrecognized arguments: {' '.join(passthrough)}")

    if args.command == "up":
        return up(localdb=not args.no_localdb)
    if args.command == "down":
        return down(args.volumes)
    if args.command == "migrate":
        return migrate()
    if args.command == "test":
        return test()
    if args.command == "command":
        return command(args.name, args.args)
    if args.command == "backfill":
        extra = ["--session", args.session]
        for flag, value in (("--drivers", args.drivers), ("--from", args.since), ("--until", args.until)):
            if value:
                extra += [flag, value]
        return backfill(extra)
    if args.command == "corners":
        return tool("backend-dev", ["python", "-m", "app.analytics.corners", "--session", args.session])
    if args.command == "anomalies":
        return tool("backend-dev", ["python", "-m", "app.anomaly_detection.run", "--session", args.session])
    if args.command == "ai-eval":
        return ai_eval(passthrough)
    if args.command == "ai-examples":
        return ai_examples(passthrough)
    if args.command == "hash-password":
        return tool("backend-dev", ["python", "-m", "app.auth.passwords"])
    if args.command == "fixtures":
        return run([sys.executable, str(ROOT / "scripts" / "record_fixtures.py")] + MVP_FIXTURES)
    if args.command == "contracts":
        return tool("producer-dev", ["python", "-m", "app.contract_samples"])
    return 1


if __name__ == "__main__":
    sys.exit(main())
