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
    python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions q101:q110   (or --set event --limit 15)
                                      run golden questions against the Gemini free tier (uses quota; GEMINI_EVAL_API_KEY from .env, else GEMINI_API_KEY)
    python scripts/dev.py ai-examples --session 11377 [--persona fan|engineer]
                                      save an answer for each example question on the fallback model (uses quota; GEMINI_EVAL_API_KEY from .env, else GEMINI_API_KEY)
    python scripts/dev.py fixtures    re-record the MVP session's OpenF1 fixtures
    python scripts/dev.py contracts   regenerate contracts/events/*.json from the fixtures

Production (spec §16): add --cloud to migrate, corners, anomalies, ai-examples or backfill to run it against
Supabase (and, for backfill, Aiven Kafka) using the settings in .env.cloud, which is git-ignored. Values from it
reach the container through the environment only; they never appear on a command line or in the output.
See docs/deployment.md.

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
CLOUD_ENV_FILE = ROOT / ".env.cloud"
CLOUD_KAFKA_KEYS = ("KAFKA_BOOTSTRAP_SERVERS", "KAFKA_SASL_USERNAME", "KAFKA_SASL_PASSWORD", "KAFKA_SSL_CA_FILE")


def run(args: list[str], env: dict[str, str] | None = None) -> int:
    """Run a command; `env` adds variables for it (their values are never printed)."""
    print("+ " + " ".join(args), flush=True)
    return subprocess.run(args, cwd=ROOT, env={**os.environ, **env} if env else None).returncode


def read_env_file(path: Path) -> dict[str, str]:
    values = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        key, sep, value = line.partition("=")
        if sep and key.strip() and not key.strip().startswith("#"):
            values[key.strip()] = value.strip().strip("'\"")
    return values


def cloud_env(kafka: bool = False) -> dict[str, str] | None:
    """Production settings from .env.cloud: the database URL, plus Aiven's SASL settings when `kafka` is set.
    Errors name the missing settings, never their values."""
    if not CLOUD_ENV_FILE.exists():
        print(f"{CLOUD_ENV_FILE.name} not found. Create it as described in docs/deployment.md.", file=sys.stderr)
        return None
    values = read_env_file(CLOUD_ENV_FILE)
    missing = [key for key in ("DATABASE_URL",) + (CLOUD_KAFKA_KEYS if kafka else ()) if not values.get(key)]
    if missing:
        print(f"Set {', '.join(missing)} in {CLOUD_ENV_FILE.name}.", file=sys.stderr)
        return None
    env = {"DATABASE_URL": values["DATABASE_URL"]}
    if kafka:
        ca_file = Path(values["KAFKA_SSL_CA_FILE"])
        if not ca_file.is_file():
            print(f"KAFKA_SSL_CA_FILE in {CLOUD_ENV_FILE.name} doesn't point to a file.", file=sys.stderr)
            return None
        env.update({
            "KAFKA_BOOTSTRAP_SERVERS": values["KAFKA_BOOTSTRAP_SERVERS"],
            "KAFKA_SECURITY_PROTOCOL": values.get("KAFKA_SECURITY_PROTOCOL") or "SASL_SSL",
            "KAFKA_SASL_MECHANISM": values.get("KAFKA_SASL_MECHANISM") or "SCRAM-SHA-256",
            "KAFKA_SASL_USERNAME": values["KAFKA_SASL_USERNAME"],
            "KAFKA_SASL_PASSWORD": values["KAFKA_SASL_PASSWORD"],
            "KAFKA_SSL_CA_PEM": ca_file.read_text(encoding="utf-8"),
        })
    return env


def env_flags(env: dict[str, str] | None) -> list[str]:
    """`-e NAME` for each variable: Docker reads the value from our environment, so it stays off the command line."""
    return [flag for name in sorted(env or {}) for flag in ("-e", name)]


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


def tool(service: str, command: list[str], env: dict[str, str] | None = None) -> int:
    return run(COMPOSE + ["--profile", "tools", "run", "--rm", "--build"] + env_flags(env) + [service] + command, env)


def migrate(env: dict[str, str] | None = None) -> int:
    return tool("backend-dev", ["python", "-m", "app.database.migrate"], env)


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


def gemini_key(*names: str) -> str:
    """The first of these variables that is set, from the environment or .env."""
    return next((v for n in names if (v := os.environ.get(n) or env_file_value(n))), "")


def ai_module(module: str, extra: list[str], keyless: tuple[str, ...], env: dict[str, str] | None = None,
              key_names: tuple[str, ...] = ("GEMINI_API_KEY",)) -> int:
    """Run an AI module in backend-dev with the Gemini key from .env; the `keyless` options need no key."""
    key = gemini_key(*key_names)
    if not key and not any(flag in extra for flag in keyless):
        print(f"Set {key_names[0]} in .env first (see .env.example).", file=sys.stderr)
        return 2
    return tool("backend-dev", ["python", "-m", module] + extra, {**(env or {}), "GEMINI_API_KEY": key})


def ai_eval(extra: list[str]) -> int:
    """The eval prefers its own key (a separate AI Studio project, so its quota never touches the app's) and falls
    back to the app's key."""
    return ai_module("app.ai.eval", extra, ("--list", "--help", "-h"),
                     key_names=("GEMINI_EVAL_API_KEY", "GEMINI_API_KEY"))


def ai_examples(extra: list[str], env: dict[str, str] | None = None) -> int:
    return ai_module("app.ai.examples", extra, ("--help", "-h"), env)


def backfill(extra: list[str], env: dict[str, str] | None = None) -> int:
    """One replay in the foreground. Locally it uses Docker's Kafka and Postgres; with `env` (--cloud) it publishes
    to Aiven and records the run in Supabase, and Render's consumer writes the events."""
    replay = ["producer", "python", "-m", "app.main", "run", "--mode", "backfill"] + extra
    # Its own producer ID, so a restarting worker never marks this run INTERRUPTED.
    if env is None:
        return run(COMPOSE + ["--profile", "localdb", "run", "--rm", "--build", "-e", "PRODUCER_ID=producer-backfill"]
                   + replay)
    env = {**env, "PRODUCER_ID": "producer-backfill"}
    # --no-deps: don't start the local Kafka the producer service depends on.
    return run(COMPOSE + ["run", "--rm", "--build", "--no-deps"] + env_flags(env) + replay, env)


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
    sub.add_parser("ai-eval", help="options pass through: --model, --questions, --set, --status, --limit, --list")
    # add_help=False so `ai-examples --help` reaches the module and prints its own usage.
    p_examples = sub.add_parser("ai-examples", add_help=False,
                                help="options pass through: --session ..., --persona ..., --model ...")
    p_backfill = sub.add_parser("backfill")
    p_backfill.add_argument("--session", required=True)
    p_backfill.add_argument("--drivers")
    p_backfill.add_argument("--from", dest="since")
    p_backfill.add_argument("--until")
    p_migrate = sub.add_parser("migrate")
    for name in ("test", "fixtures", "contracts"):
        sub.add_parser(name)
    for cloud_capable in (p_migrate, p_corners, p_anomalies, p_examples, p_backfill):
        cloud_capable.add_argument("--cloud", action="store_true",
                                   help="run against production (Supabase, and Aiven for backfill) using .env.cloud")
    args, passthrough = parser.parse_known_args()
    if passthrough and args.command not in ("ai-eval", "ai-examples"):
        parser.error(f"unrecognized arguments: {' '.join(passthrough)}")

    env = None
    if getattr(args, "cloud", False):
        env = cloud_env(kafka=args.command == "backfill")
        if env is None:
            return 2

    if args.command == "up":
        return up(localdb=not args.no_localdb)
    if args.command == "down":
        return down(args.volumes)
    if args.command == "migrate":
        return migrate(env)
    if args.command == "test":
        return test()
    if args.command == "command":
        return command(args.name, args.args)
    if args.command == "backfill":
        extra = ["--session", args.session]
        for flag, value in (("--drivers", args.drivers), ("--from", args.since), ("--until", args.until)):
            if value:
                extra += [flag, value]
        return backfill(extra, env)
    if args.command == "corners":
        return tool("backend-dev", ["python", "-m", "app.analytics.corners", "--session", args.session], env)
    if args.command == "anomalies":
        return tool("backend-dev", ["python", "-m", "app.anomaly_detection.run", "--session", args.session], env)
    if args.command == "ai-eval":
        return ai_eval(passthrough)
    if args.command == "ai-examples":
        return ai_examples(passthrough, env)
    if args.command == "hash-password":
        return tool("backend-dev", ["python", "-m", "app.auth.passwords"])
    if args.command == "fixtures":
        return run([sys.executable, str(ROOT / "scripts" / "record_fixtures.py")] + MVP_FIXTURES)
    if args.command == "contracts":
        return tool("producer-dev", ["python", "-m", "app.contract_samples"])
    return 1


if __name__ == "__main__":
    sys.exit(main())
