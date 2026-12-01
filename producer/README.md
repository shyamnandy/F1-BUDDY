# Producer

Fetches a historical race from OpenF1 and publishes it to Kafka as events (spec §5–§7). It never writes telemetry to the database; it uses Postgres only for its control-plane tables (`producer_commands`, `producer_status`, `producer_runs`, `replay_checkpoints`).

## Modes

| Command | Used on | What it does |
|---|---|---|
| `python -m app.main worker` | Render, Docker Compose | Every 2 s: expires stale commands, claims the oldest pending one, runs it, and writes a heartbeat every 10 s |
| `python -m app.main run --session 11377 --mode backfill [--drivers 3,63] [--speed 1] [--from ISO] [--until ISO]` | A laptop, for loading whole races | Runs one replay in the foreground and exits. It still registers in `producer_runs`, so only one replay can be active across machines |

Commands (inserted by the API, or locally with `python scripts/dev.py command …`):

| Command | Arguments | Result |
|---|---|---|
| `start` | `session_key`, `mode` (`paced` or `backfill`), `speed`, `drivers`, `from`, `until` (all optional except `session_key`) | `accepted` with `replay_id` and the effective speed. `rejected` if a replay is already active or an argument is invalid |
| `pause` | — | Holds at the next sample, once what was sent is confirmed |
| `resume` | `replay_id` (optional) | Continues a paused replay. Otherwise restarts a stopped, failed or interrupted one from its last checkpoint (the latest, if no ID is given) |
| `stop` | — | Confirms what was sent, then stops. The checkpoint stays at the last whole window |

Commands older than 60 s are marked `expired` and never run.

## How a replay works

1. **Reference data:** the session, drivers, laps, stints, pit, race control, weather and the official classification (`session_result`) go to `f1.session.reference`, keyed `"{session_key}"`. Once Kafka confirms them, a checkpoint is written.
2. **Car data:** window by window (300 s by default) inside the session's start and end times. Each driver is fetched separately, then the rows are merged by time and published to `f1.telemetry.raw`, keyed `"{session_key}:{driver_number}"`. The next window is fetched while the current one is published.
3. **After each window:** a flush that confirms every message, then a checkpoint. If any delivery failed, the run is `FAILED` and the checkpoint stays where it was.
4. **Paced mode:** samples are released at their real spacing divided by the speed. **Backfill:** as fast as the publish cap (`MAX_PUBLISH_MSGS_PER_S`, default 250) and OpenF1's rate limit allow. The speed is clamped so that `drivers × 3.8 Hz × speed` stays under the cap.
5. **OpenF1 401 or 403:** this happens for every free request while an F1 session is live. The replay pauses with the reason, and `resume` retries.

Raw OpenF1 records are published unchanged (missing fields are filled with null). Placeholder values such as `brake: 104` are counted in the logs, not changed. Event IDs are deterministic (spec §6.2), so sending a window again creates no duplicate rows.

## Settings

See `.env.example`. Required: `DATABASE_URL` and `KAFKA_BOOTSTRAP_SERVERS`. Give each machine its own `PRODUCER_ID` (e.g. `producer-render`, `producer-laptop`). When a worker restarts, it marks only *its own* abandoned runs as `INTERRUPTED`.

## Tests

`python scripts/dev.py test` runs them inside Docker against a real Postgres and Kafka. The unit tests (`-m "not integration"`) need neither. No test calls OpenF1: they use the recorded fixtures in `fixtures/openf1/11377/`.
