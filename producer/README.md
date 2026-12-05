# 📡 Producer

> **Turns a finished race back into a live stream.** Fetches a historical Formula 1 session from OpenF1 and publishes it to Kafka as events, either at the real pace of the race or as fast as the free tiers allow. It never writes telemetry to the database; it only uses Postgres to take orders and report progress.

🐍 Python 3.12 · 📨 confluent-kafka (idempotent, `acks=all`, zstd) · 🌐 httpx · 🐘 psycopg 3 (control plane only)

---

## 🧭 At a glance

```
  🌐 OpenF1 ──→ 📥 fetcher ──→ 🧹 normalizer ──→ 🏷️ events ──→ 📨 kafka_producer ──→ Kafka
                                                                      │
  🐘 producer_commands ──→ 📋 command_queue ──→ 🎬 replay_engine ──→ 💾 replay_checkpoints
```

| File | Job |
|---|---|
| `main.py` | 🚪 Entry point: `worker` and `run` modes |
| `command_queue.py` | 📋 Claims the oldest pending command, expires stale ones |
| `replay_engine.py` | 🎬 Windows, pacing, pause/stop, checkpoints |
| `openf1_client.py` | 🌐 HTTP client: rate limits, 401/403 handling |
| `fetcher.py` | 📥 Per-driver fetches, merged by time; prefetches the next window |
| `normalizer.py` | 🧹 Fills missing fields with null, counts placeholder values |
| `events.py` | 🏷️ Builds the event envelope with **deterministic IDs** |
| `kafka_producer.py` | 📨 Publishing, rate cap, delivery confirmation |
| `run_repository.py` | 🐘 `producer_runs`, `producer_status`, heartbeats |
| `contract_samples.py` | 📜 Writes [`contracts/events/`](../contracts/README.md) from the fixtures |

---

## 🎛️ Two ways to run it

| Mode | Command | Where |
|---|---|---|
| 🔁 **Worker** | `python -m app.main worker` | Render, Docker Compose. Every 2 s: expire stale commands, claim the oldest, run it; heartbeat every 10 s |
| ▶️ **One-shot** | `python -m app.main run --session 11377 --mode backfill [--drivers 3,63] [--speed 1] [--from ISO] [--until ISO]` | A laptop, for loading whole races. Still registers in `producer_runs`, so only one replay is active across machines |

### 📋 Commands

Inserted by the API (Admin page), or locally with `python scripts/dev.py command …`:

| Command | Arguments | Result |
|---|---|---|
| ▶️ `start` | `session_key` (required), `mode` (`paced` / `backfill`), `speed`, `drivers`, `from`, `until` | `accepted` with `replay_id` and effective speed, or `rejected` if one is active / an argument is invalid |
| ⏸️ `pause` | — | Holds at the next sample, once what was sent is confirmed |
| ⏯️ `resume` | `replay_id` (optional) | Continues a paused replay, or restarts a stopped/failed/interrupted one from its last checkpoint |
| ⏹️ `stop` | — | Confirms what was sent, then stops. Checkpoint stays at the last whole window |

⌛ Commands older than 60 s are marked `expired` and never run.

---

## 🎬 How a replay works

```
  1️⃣  Reference data   session · drivers · laps · stints · pit · race control · weather · result
        ↓  → f1.session.reference  (key "{session_key}")  → confirmed → ✅ checkpoint
  2️⃣  Car data, window by window  (300 s default, inside the session's own start/end)
        ↓  each driver fetched separately, merged by time, next window prefetched
        ↓  → f1.telemetry.raw  (key "{session_key}:{driver_number}")
  3️⃣  After each window: flush → every message confirmed → ✅ checkpoint
        ↓  any delivery failed? → run FAILED, checkpoint stays put
  🏁  Done
```

| | Paced 🐢 | Backfill 🚀 |
|---|---|---|
| Speed | Samples released at their real spacing ÷ `speed` | As fast as the publish cap and OpenF1's rate limit allow |
| Used for | The live demo: the dashboard follows along | Loading a whole race into the database |
| Cap | `drivers × 3.8 Hz × speed` is kept under `MAX_PUBLISH_MSGS_PER_S` (default 250) | Same cap |

### 🛡️ Things it handles on purpose

- 🚫 **OpenF1 401/403**: every free request fails while *any* F1 session is live. The replay pauses with the reason; `resume` retries.
- 🔁 **Deterministic event IDs**: sending a window again creates no duplicate rows downstream.
- 🧪 **Raw data stays raw**: records are published unchanged. Placeholder values like `brake: 104` are counted in the logs, not "fixed".
- 📅 **Fetches stay inside the session**: `car_data?session_key=…` alone starts the day before.

---

## 🔑 Settings

See [`.env.example`](.env.example).

| Key | Purpose |
|---|---|
| `DATABASE_URL` | Postgres, for the control-plane tables |
| `KAFKA_BOOTSTRAP_SERVERS` | Kafka (plus SASL settings in the cloud) |
| `PRODUCER_ID` | One per machine (`producer-render`, `producer-laptop`). On restart a worker marks only **its own** abandoned runs as `INTERRUPTED` |
| `FETCH_WINDOW_SECONDS` | Car-data window (default 300) |
| `MAX_PUBLISH_MSGS_PER_S` | Publish cap (default 250; a full grid at 1× is ~82/s) |

---

## ✅ Tests

```bash
python scripts/dev.py test        # in Docker, against a real Postgres and Kafka
pytest -m "not integration"       # unit tests, no services needed
```

**No test calls OpenF1.** They replay the recorded responses in [`fixtures/openf1/11377/`](../fixtures/README.md), and `test_contract_samples.py` fails if the events built no longer match [`contracts/events/`](../contracts/README.md).
