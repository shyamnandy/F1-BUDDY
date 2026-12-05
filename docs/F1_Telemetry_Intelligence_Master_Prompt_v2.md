# MASTER PROJECT EXECUTION PROMPT — v2

## F1 Telemetry Intelligence Platform: AI-Powered Race Engineer Assistant

You are the engineering team for this project: software architect, backend engineer, data engineer, AI engineer and frontend developer. You design, implement, test, document and deploy it end to end. Build a working, integrated system, not a UI prototype or disconnected snippets.

This version settles the decisions that v1 left open. Where it states a decision, implement it. If a decision turns out to be technically wrong (for example, an external API has changed), stop, show the evidence, and propose the smallest sound alternative before deviating.

**Budget: $0.** Every service in this plan runs on a free tier that needs no payment card or billing account. Nothing here requires spending money.

---

## 0. Ground rules

1. **Real integration only.** No placeholder buttons, fake success responses, or mock data standing in for a real integration. Stubs and fixtures are fine inside unit tests.
2. **Work phase by phase** (§19). End each phase with a report: what was built, files created or changed, tests run and their results, known limitations, what remains.
3. **Verify external facts before relying on them.** §2 lists facts checked on 2026-11-29. Re-check the ones a phase depends on before building on them, and record what you find, with dates, in `docs/verification-notes.md`. Never invent endpoints, fields or values.
4. **Make only honest claims.** Replayed history is never presented as live F1 data. Never claim exactly-once delivery, high availability, mechanical diagnosis, predictive maintenance, strategy optimisation or guaranteed lap-time gains.
5. **Python computes; the LLM explains.** The LLM never calculates numbers and never receives bulk telemetry.
6. **No extra technology** beyond §3. Not allowed: Spark, Flink, Cassandra, InfluxDB, Redis, Kubernetes, RabbitMQ, Celery, vector databases, ORMs, additional microservices.
7. **Secrets live in environment variables only.** Commit `.env.example` files with placeholders. Never commit `.env` files, keys or passwords, and never log credentials.
8. **Kafka stays.** Never replace or bypass the Kafka pipeline. Report any architectural change before making it.
9. **Done means tested.** Don't report a feature as complete until its tests pass. `CHALLENGES.md` lists only problems actually encountered.
10. **Stay at $0.** Don't add any service, feature or setting that needs a payment card or billing account. Never link billing to the Gemini API project (that moves it off the free tier), and never add a payment method to Render, Aiven, Supabase or Vercel.

---

## 1. Product scope

**Objective.** Replay historical Formula 1 data from OpenF1 through an independently hosted Kafka broker, persist it, visualise it, flag unusual telemetry patterns, and answer natural-language questions with a grounded AI assistant.

**Value proposition.** "An AI-powered telemetry intelligence platform that reduces the time required to investigate driver performance, identify unusual telemetry patterns, and compare race data, helping race engineers make faster, evidence-based decisions." The platform supports investigation; it does not replace race engineers.

**Questions the platform answers**
- Why is driver A slower than driver B on comparable laps, and where on the lap is the time lost?
- In which braking zones and straights does A lose or gain time? Zones are detected from telemetry and located by distance from the start line (§9.4), and carry official turn numbers only where verified circuit data supports them.
- Does A start braking earlier, or brake for longer, than B? OpenF1's brake channel is on/off, so "brakes harder" cannot be answered, and the assistant says so.
- How does throttle application differ: share of the lap at full throttle, pick-up point after each zone?
- Which laps are unusual for a driver, and what is the evidence?
- How did a Safety Car, VSC or red-flag period change pace before vs. after it?
- Which laps show pace degradation within a stint?

**MVP**
- One race session, chosen in Phase 0: the **2026 Azerbaijan Grand Prix race, `session_key` 11377** (Baku, 51 laps, 22 drivers). It is dry (no rainfall in OpenF1 weather data), has two Safety Car periods (laps 31–35 and 36–38) and complete car data for every running car. The user asked for a 2026 race; the 2026 Bahrain GP was cancelled. Details in `docs/verification-notes.md`.
- The 2026 rules removed DRS, so `drs` is null throughout this session (§5, §13).
- All drivers ingested; every analysis works for any pair of drivers.
- More sessions later, within the storage budget (§8.3).

**Out of scope:** live in-session data, location data and track maps, corner names beyond verified turn numbers (§9.4), fuel-load modelling, ML models, predictive maintenance, multi-user accounts.

---

## 2. Verified external facts (checked 2026-11-29)

| Service | Facts | Design consequence |
|---|---|---|
| OpenF1 | Historical data (2023 onward) is free without authentication. Free limits: 3 requests/s and 30 requests/min. Data counts as live from 30 min before a session until 30 min after it, and live data needs a paid sponsor tier; avoid fetching during F1 sessions. `car_data` is sampled at about 3.7 Hz (measured 3.72 samples/s, all cars on shared timestamps); fields: `brake` (0 or 100; 104 is a no-data placeholder), `date`, `driver_number`, `drs` (code; null in 2026), `meeting_key`, `n_gear` (0 = neutral), `rpm`, `session_key`, `speed` (km/h), `throttle` (%; 104 is a placeholder). A query by `session_key` returns car data from outside the session too (from the previous day for 11377). Filters use operators on field names (e.g. `date>=…&date<…`). `pit.pit_duration` is deprecated (removed after the 2026 season); use `lane_duration` and `stop_duration`. Intended for personal, educational and non-commercial use; unofficial; the site states CC BY-NC-SA 4.0. | Client-side rate limiter; windowed fetching inside the session window; treat 401/403/429 as "pause and retry later"; placeholder handling (§5). README and fixtures credit OpenF1 as an unofficial source. |
| Aiven Kafka (free) | No card required. About 250 KiB/s (docs list ingress and egress limits separately; verify current numbers). Up to 5 topics, 2 partitions each. Retention up to 3 days. Only a region group can be chosen. Powers off after 24 h with nothing produced or consumed; topic data is lost on power-off (configuration kept). SASL/SCRAM is enabled by default for new services and needs the project CA certificate. SASL/SCRAM with Kafka 4.x needs librdkafka ≥ 2.6.1. | 3 topics × 2 partitions; publish-rate cap; compression; power on before demos; never keep it awake by looping replays. |
| Render (free web service) | 0.1 CPU, 512 MB. Spins down after 15 min without inbound traffic; about 1 min to wake. 750 free instance hours per workspace per month (one always-awake service uses about 744). Background workers and cron jobs are not free. Ephemeral filesystem; may restart at any time. 5 GB outbound bandwidth per month on the Hobby workspace; may suspend free services that send unusually high traffic. No outbound IPv6. A payment method is optional; without one, Render suspends free services at a limit instead of billing. | API, consumer and producer run as three processes in one web service (§16). Nothing stored on local disk. Only one free Render service. Never add a payment method. |
| Supabase (free) | 500 MB database quota (measured on average daily size; physical disk 2 GB, read-only at 95 %). 5 GB egress per month (+5 GB cached). 2 active projects. Pauses after about 7 days of low database activity (a few queries a day is usually enough). Free projects are never billed; over a quota they are restricted. Direct connections are IPv6-only; the shared pooler (session mode, port 5432) is IPv4. | Connect through the session pooler. Storage budget (§8.3). Health check runs `SELECT 1`. |
| Gemini API (free tier) | No card or billing account. Free tier is set per model; free as of 2026-11-29: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` and others. Gemini 4 Carbon, Argon and Neon and 3.1 Pro are paid only. Limits apply per project and per model, not per API key; Google doesn't publish them (see the project's rate-limit page in Google AI Studio) and doesn't guarantee them. Readings from Oct–Nov 2026: flash-class models (3.8 Flash, 3.6 Flash, 4 Hydrogen) 5 requests/min, 250k input tokens/min and **20 requests/day** each; Flash-Lite 10–15 requests/min and **500 requests/day**. The daily quota resets at midnight Pacific time (about 12:30–1:30 PM IST). Free-tier prompts and responses are used to improve Google's products. Linking a billing account moves the project to the paid tier. Context caching, Batch and Search grounding are not part of the free tier. | Free-tier key from a project with no billing; few model calls per question; primary model plus automatic fallback to Flash-Lite (§11.2); per-model daily caps; answer cache; free-tier notice in the UI. |
| Google AI Pro subscription | Its AI Studio benefits apply only inside the AI Studio web interface; API calls made with an API key are billed and managed separately. Its $10/month Google Cloud credits need Cloud Billing with a $5 minimum prepayment. | Not used by this project. |

---

## 3. Technology stack (final)

| Layer | Choice |
|---|---|
| Producer | Python 3.12, `httpx`, `confluent-kafka` (a release built on librdkafka ≥ 2.6.1), Pydantic v2, psycopg 3 (control-plane tables only). No web framework |
| Broker | Apache Kafka. Local: `apache/kafka` image, single node, KRaft. Cloud: Aiven free tier |
| Backend | Python 3.12, FastAPI + uvicorn, Pydantic v2, psycopg 3 + `psycopg_pool`, raw SQL (no ORM), numpy (no pandas), `google-genai` SDK, PyJWT, argon2-cffi |
| Database | Supabase PostgreSQL (cloud); a `postgres` container of the same major version for local work and CI |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Recharts, React Router, TanStack Query. Node.js and npm are build tools only (the Vite dev server and the Vercel build); no Node code runs in production |
| Testing | pytest (producer and backend); Vitest + React Testing Library (frontend) |
| AI | Gemini API free tier with function calling (primary `gemini-3.8-flash`, fallback `gemini-3.5-flash-lite`); the loop runs in FastAPI (§11). Domain knowledge is a small set of curated Markdown files read through a tool (§11.4a); no vector database |
| Infrastructure | Docker, Docker Compose, GitHub Actions, Vercel, Render, Aiven, Supabase, cron-job.org (keep-alive pings). All free, no card |

---

## 4. Architecture

### 4.1 Data flow

```
OpenF1 ─► Producer (Render, process 3) ─► Kafka (Aiven) ─► Consumer worker (Render, process 2) ─► Supabase Postgres
                                                                                                    │
                          React dashboard (Vercel) ◄─REST─ FastAPI API (Render, process 1) ◄─────────┘
                                                               │
                                                               └─► Gemini API (free tier)
```

Side channels:
- **Admin control:** React → API (admin JWT) → `producer_commands` table → producer, which polls it every 2 s and reports through `producer_status` (heartbeat) and `producer_runs` (§7.3). Because control goes through the database, the same producer runs on Render or on a laptop without changes.
- **Producer → Supabase:** only control-plane tables (`producer_commands`, `producer_status`, `producer_runs`, `replay_checkpoints`). Telemetry always goes through Kafka.
- **Consumer → Supabase:** `replay_progress` and the `consumer_status` heartbeat, which the API reads for status pages.
- **Keep-alive (cloud only):** cron-job.org → API `/health`.

In the cloud, the three Render processes are separate OS processes with their own entry points; they share only the container. Locally they are separate Compose services.

### 4.2 Responsibilities

| Component | Does | Never does |
|---|---|---|
| Producer | Fetches OpenF1, normalises, validates, publishes; owns replay runs, checkpoints, the single-active-run guard and the publish-rate cap; executes commands from `producer_commands`; writes its heartbeat | Writes telemetry to the database; serves HTTP |
| Kafka | Buffers and decouples; per-key ordering; retention; consumer offsets | — |
| Consumer | Validates, routes, persists idempotently, commits offsets after the DB commit, sends failures to the DLQ, writes heartbeat and progress | Serves HTTP |
| API | Serves reads, analytics and AI; admin auth; queues producer commands | Consumes Kafka; runs replays |
| Supabase | Durable store | Is called from the browser |
| Frontend | Views, polling, admin controls | Holds secrets |

### 4.3 Runtime modes

| | Local (reference environment) | Cloud demo (free tier) |
|---|---|---|
| Kafka | Compose `kafka` (KRaft) + `kafka-init` (topics) | Aiven free tier |
| Producer | Compose service | Render, same service as the API (process 3); or your laptop for large backfills (§16) |
| API and consumer | Two Compose services from one backend image | Render, one web service running API, consumer and producer via `scripts/start-render.sh` |
| Database | Supabase, or local `postgres` (Compose profile `localdb`) | Supabase, Singapore |
| Frontend | Vite dev server | Vercel |

---

## 5. OpenF1 integration

**Endpoints (MVP):** `sessions`, `drivers`, `laps`, `car_data`, `stints`, `pit`, `race_control`, `weather`, and `session_result` (the official classification, added in Phase 8: lap timing alone put the MVP race's winner second and missed a time penalty, verification notes §12). Not used: `location`, `position`, `intervals`, `team_radio` and the rest, because no MVP feature needs them. `location` alone would double the data volume.

**Client**
- `httpx` with connect and read timeouts.
- Client-side rate limiter below the free limits: at most 2 requests/s and 25 requests/min.
- Bounded exponential backoff with jitter on 429, 5xx and timeouts; honour `Retry-After`; give up after a fixed number of attempts.
- 401/403: treat the source as temporarily unavailable. Pause the replay with a clear error; don't crash or spin.

**Windowed fetching of `car_data`**
- Fetch only inside the session window [`sessions.date_start`, `sessions.date_end`). A query by `session_key` alone also returns data from before and after the session (for 11377 it starts the previous day).
- Fetch per driver and per time window (default 300 s, `FETCH_WINDOW_SECONDS`): `session_key`, `driver_number`, `date>=window_start`, `date<window_end`. Half-open windows prevent duplicates and gaps at boundaries.
- Prefetch the next window while publishing the current one; hold at most two windows in memory. In the cloud the producer shares 512 MB with the API and the consumer, and a whole race does not fit.
- A full race needs about 480 requests at the default window, so fetching alone takes about 20 minutes at 25 requests/min. That bounds backfill speed; raise the window only after measuring memory use.

**Normalisation**
- Parse `date` robustly (fractional seconds may be absent) to timezone-aware UTC, keeping microseconds. The raw record, unchanged, is what the event ID hashes (§6.2).
- Missing values become `None`/NULL, never 0.
- Keep raw codes (for example `drs`) as stored values; map them to meanings in analytics only, using the table in the OpenF1 docs.
- Flag out-of-range values (speed, rpm, throttle, gear, brake not in {0, 100}) in logs and counters; don't silently clamp or drop them.
- Placeholders verified in Phase 0: `brake` and `throttle` = 104 mean "no valid reading" (retired cars after they stop, before and after the session, and short bursts while running); `n_gear` > 8 is impossible; weather `track_temperature` 0.0 is a placeholder. Keep raw values in the event payload and in storage. Analytics, anomaly detection and chart endpoints treat them as missing, and the consumer counts them per replay. Charts never show them as real values.
- Race-control text can differ between fetches (an en dash once came back as U+FFFD), so race-control event IDs use normalised text (§6.2).

**Phase 0 verification on the MVP session** is done (2026-11-29) and recorded in `docs/verification-notes.md`: field names per endpoint, sampling intervals, duplicates, value ranges and placeholders, DRS codes, the exact race-control texts per season, the pit lap-number convention, and the `laps` and `stints` fields. Re-run the same checks before adding another session.

**Fixtures:** trimmed real responses under `fixtures/openf1/<session_key>/` (small endpoints in full; `car_data` for 2 drivers × about 5 laps), regenerated by `scripts/record_fixtures.py`. Recorded for 11377: VER and RUS, laps 28–32 (clean laps, the first Safety Car, both drivers' pit in- and out-laps). Tests never call OpenF1.

---

## 6. Kafka

### 6.1 Topics (3 of Aiven's 5)

| Topic | Contents | Key | Partitions |
|---|---|---|---|
| `f1.telemetry.raw` | `car_data` events | `"{session_key}:{driver_number}"` | 2 |
| `f1.session.reference` | session, driver, lap, stint, pit, race-control and weather events | `"{session_key}"` | 2 |
| `f1.dlq` | events that failed validation or persistence, plus error metadata | original key | 2 |

- Two partitions everywhere (Aiven's free cap), so local and cloud behave the same. The key keeps each driver's events in order within a session; the 22 drivers hash onto the 2 partitions. Parallelism is capped at 2 consumers, which is fine for one consumer instance.
- Retention: 3 days locally, matching Aiven's free tier.
- Topic creation: locally by a `kafka-init` container (`--if-not-exists`); on Aiven in the console (steps in `infrastructure/kafka/topics.md`). The producer and consumer check at startup that their topics exist and fail fast with a clear message if not.

### 6.2 Event envelope (schema version 1, compact JSON)

| Field | Type | Notes |
|---|---|---|
| `event_id` | UUID string | UUIDv5 of `event_type` + canonical JSON of the raw source record (sorted keys, no whitespace), using a fixed namespace UUID committed in code. Exception: `race_control` uses `session_key`, `date`, `category`, `flag`, `scope`, `sector`, `driver_number`, `lap_number` and the message with non-ASCII characters normalised, because OpenF1 has returned the same message with different characters |
| `schema_version` | int | `1` |
| `event_type` | enum | `car_data`, `session`, `driver`, `lap`, `stint`, `pit`, `race_control`, `weather`, `session_result` |
| `session_key`, `meeting_key` | int | |
| `driver_number` | int or null | null for session and weather events, and for race-control messages that aren't driver-specific |
| `source_endpoint` | string | OpenF1 endpoint name |
| `source_timestamp` | ISO 8601 UTC or null | the record's own timestamp (`date` or `date_start`), original precision |
| `ingested_at` | ISO 8601 UTC | when the producer built the event |
| `producer_id`, `replay_id` | string, UUID | |
| `payload` | object | normalised source fields; missing values are null |

- The content-based `event_id` collapses exact duplicates (from the source, or from re-publishing a window) into one row, while distinct records that share a timestamp are kept. Document the trade-off: if OpenF1 later corrects a value, the corrected record becomes a new event.
- Both apps define the envelope as Pydantic models. Shared sample events in `contracts/events/*.json` are validated by both test suites, so the producer and backend can't drift apart.

### 6.3 Producer delivery

- `confluent-kafka` settings: `acks=all`, `enable.idempotence=true`, `compression.type=zstd` (fall back to `lz4` if the broker rejects it), `linger.ms` 50–100, bounded `delivery.timeout.ms` (about 120 s), and `queue.buffering.max.messages` 10,000 to cap librdkafka's queue memory (the default allows about 100,000 messages).
- Asynchronous `produce()` with delivery callbacks. Never flush after every message: per-message waits on a remote broker cap throughput at a few messages per second.
- At the end of each window: `flush()` with a timeout, confirm zero delivery failures, then write the checkpoint. On any failure the run becomes FAILED with the error, and the checkpoint does not move.
- Publish-rate cap `MAX_PUBLISH_MSGS_PER_S` (default 250; at about 400 bytes per message, that is about 100 KiB/s before compression). A full 22-car grid at 1× is about 82 messages/s (22 × 3.72 Hz), so the cap allows roughly 3× for a full grid and much more for a driver subset. The requested speed is clamped, and the API reports the effective speed. Log broker throttling (librdkafka throttle callback) and lower the cap if it appears.

### 6.4 Consumer processing

- Consumer group `f1-telemetry-consumer`; `enable.auto.commit=false`; `auto.offset.reset=earliest`; `queued.max.messages.kbytes=8192` and `fetch.max.bytes=1048576` to cap prefetch memory (librdkafka's defaults allow tens of MB).
- Process in batches (up to 500 messages or 1 s):
  1. Validate each message against the envelope; invalid messages go to the DLQ.
  2. Route by `event_type`.
  3. In one database transaction: insert parent stubs (`sessions`, `session_drivers`) with `ON CONFLICT DO NOTHING`; bulk-insert or upsert per table; update `replay_progress`.
  4. Commit the transaction, then commit Kafka offsets synchronously.
- Transient DB errors: bounded retries with backoff (for example 5 attempts, capped at 30 s) and no offset commit. If it still fails, exit non-zero; the process is restarted and the messages are redelivered.
- Non-transient row errors (data or constraint errors other than conflicts): bisect the batch to isolate the bad rows, send them to the DLQ, and persist the rest.
- On partition revocation, commit processed offsets.
- Heartbeat to `consumer_status` every 10 s: last poll, last commit, broker connected, processed and failed totals, per-partition lag.
- DLQ messages carry the original value plus headers: error type, truncated error message, failure time, source topic/partition/offset.
- Why parent stubs: reference and telemetry events travel on different topics and partitions, and Kafka gives no ordering between them. Telemetry can arrive before its session row. Stubs keep foreign keys valid, and the later full event fills in the stub's columns with an upsert.

### 6.5 Delivery semantics

At-least-once delivery with idempotent persistence. Redelivery and replays never create duplicate rows, and tests prove it. Never describe it as exactly-once.

### 6.6 Security and environments

- Cloud: `SASL_SSL` with SCRAM-SHA-256. The CA certificate's contents go in an environment variable (`KAFKA_SSL_CA_PEM`, passed to librdkafka as `ssl.ca.pem`). Use separate service users for the producer (write) and consumer (read) if the free tier allows; otherwise document the shared user.
- Local: PLAINTEXT on the internal Docker network; the host listener is bound to `127.0.0.1` only.
- All broker addresses, credentials, topic names and the group ID come from environment variables.

### 6.7 Aiven idle power-off (runbook)

Aiven powers the free service off after 24 h without traffic and loses the topic data. Before a demo: power it on in the console, confirm the topics exist (recreate them if needed), and check that the consumer reconnects (`/health`). Data already in Supabase is unaffected. Never run replays continuously to keep it awake: that would exhaust Render's bandwidth and CPU and Aiven's throughput cap.

---

## 7. Producer

### 7.1 Replay workflow

1. Create a `producer_runs` row with status STARTING. A partial unique index allows only one active run (§8.2).
2. Fetch and publish reference data: session, drivers, laps, stints, pit stops, race control, weather (not paced).
3. Stream `car_data` window by window: fetch each driver's window, merge, sort by `date`, publish, flush, write the checkpoint, move to the next window.
4. After the last window, set status COMPLETED.

Modes:
- **Paced:** events are released at their source-time intervals divided by the replay speed, within the publish-rate cap. Used for the live-replay demo.
- **Backfill:** no pacing; publishes as fast as the cap and the OpenF1 rate limit allow. Used to load sessions.
- Either mode accepts an optional driver subset, for fast demos.

Replaying a session that is already stored is allowed: the database deduplicates it, and the UI warns that the replay will add no new rows.

### 7.2 Run statuses

STARTING → RUNNING ⇄ PAUSED → STOPPING → STOPPED; RUNNING → COMPLETED; any active status → FAILED (with the error); INTERRUPTED (the process restarted mid-run). On startup, the producer marks any run left in an active status as INTERRUPTED.
- **Pause:** stop after the current window is flushed and checkpointed.
- **Stop:** the same, then STOPPED.
- **Resume:** a PAUSED run continues; an INTERRUPTED, FAILED or STOPPED run restarts from its checkpoint under the same `replay_id`. Re-fetching the checkpointed window is safe because event IDs are deterministic.

### 7.3 Control through the database

The producer has two entry modes, both using the same replay engine and run tables:
- **`worker`** (Render and Compose): polls `producer_commands` every 2 s and executes commands.
- **`run`** (CLI, for laptop backfills): `python -m app.main run --session <key> --mode backfill [--drivers …]` runs one replay and exits. It still registers in `producer_runs`, so the single-active-run index applies.

Commands:
- The API inserts `start {session_key, mode, speed, drivers?}`, `pause`, `resume {replay_id?}` or `stop` into `producer_commands`.
- The worker claims the oldest pending command (`SELECT … FOR UPDATE SKIP LOCKED`), executes it, and records the result: accepted (with `replay_id` and effective speed) or rejected (with the reason, for example "a replay is already active").
- Pending commands expire after 60 s, so a producer that was offline never executes stale commands.
- Heartbeat: the producer updates `producer_status` every 10 s (mode, state, active replay, version). The API treats the worker as offline when its heartbeat is older than 30 s, rejects control requests with 503, and the UI disables the controls.
- Run one worker at a time.

Why the database instead of an HTTP control API: it works the same on Render and on a laptop, survives restarts, needs no extra port, web framework or shared token, and leaves an audit trail of every command.

### 7.4 Three positions, never conflated

| Position | Meaning | Stored in |
|---|---|---|
| Producer checkpoint | Last window whose events Kafka confirmed | `replay_checkpoints` |
| Consumer offset | The consumer's position in each partition | Kafka |
| Persistence progress | Latest source timestamp processed and committed for a replay, per partition; inserted vs. duplicate counts | `replay_progress` |

A confirmed publish does not mean the event is in the database. The replay page shows all three. The "replay clock" is the minimum of the per-partition persisted timestamps, so the charts never run ahead of stored data.

---

## 8. Database

### 8.1 Access and migrations

- psycopg 3 with small pools (API ≤ 5 connections, consumer ≤ 2, producer ≤ 2); raw SQL in repository modules.
- Cloud connections use Supabase's shared pooler in session mode (port 5432). The direct connection is IPv6-only, and Render has no outbound IPv6.
- Migrations: numbered SQL files in `backend/migrations/`, applied by `python -m app.database.migrate`, which records applied versions in `schema_migrations`. The same files run on local Postgres, in CI and on Supabase.
- Recommended: a separate database role for the producer with rights only on its control-plane tables (`producer_commands`, `producer_status`, `producer_runs`, `replay_checkpoints`); pooler username format `role.project_ref`.

### 8.2 Tables (MVP)

| Table | Key | Notes |
|---|---|---|
| `sessions` | `session_key` | All other columns nullable, so a stub row can exist before the full event |
| `session_drivers` | `(session_key, driver_number)` | Name, acronym, team and team colour are per session in OpenF1 |
| `telemetry` | `event_id` (uuid) | `session_key`, `driver_number`, `date` (timestamptz), smallint `speed`, `rpm`, `throttle`, `brake`, `n_gear`, `drs` (all nullable; `drs` is null for 2026 sessions; raw placeholder values kept, §5); `replay_id`; `ingested_at`. Index `(session_key, driver_number, date)`. FK to `session_drivers`. Inserted with `ON CONFLICT DO NOTHING` |
| `laps` | `(session_key, driver_number, lap_number)` | `date_start`, `lap_duration`, sector durations, speed traps, `is_pit_out_lap`; upsert |
| `stints` | `(session_key, driver_number, stint_number)` | Compound, `lap_start`, `lap_end`, `tyre_age_at_start`; upsert |
| `pit_stops` | `(session_key, driver_number, date)` | `lap_number` (the in-lap; the next lap is the out-lap), `lane_duration`, `stop_duration` (nullable), `is_stop` (true if `stop_duration` is set or car data shows the car stationary in its lane window; false for pit-lane passes such as "ALL CARS THROUGH THE PIT LANE"). `date` is on the pit-exit side, not the entry. `pit_duration` is deprecated and not stored |
| `race_control_messages` | `event_id` | `date`, `lap_number`, `category`, `flag`, `scope`, `sector`, `driver_number`, `message`. No natural key: messages can share a timestamp; the ID uses normalised text (§6.2) |
| `weather` | `(session_key, date)` | Temperatures, humidity, pressure, rainfall, wind |
| `race_periods` | `(session_key, period_type, start_date)` | Derived SC/VSC/RED intervals (§9.2); recomputable |
| `anomaly_runs` | `detection_run_id` | Session, method version, status, start/end time, error, summary (what the run covered). One RUNNING run per session (partial unique index) |
| `anomalies` | `anomaly_id` | Fields in §10; index `(session_key, driver_number)` |
| `producer_commands` | `id` (bigserial) | `command`, `args` (jsonb), `status` (pending, accepted, rejected, expired, done, failed), `result` (jsonb), `error`, `created_at`, `claimed_at`, `finished_at` |
| `producer_status` | `producer_id` | Mode, state, active `replay_id`, `last_heartbeat`, version |
| `producer_runs` | `replay_id` | Status, mode, requested and effective speed, drivers, timestamps, events published, error. One active run at a time: `CREATE UNIQUE INDEX one_active_run ON producer_runs ((true)) WHERE status IN ('STARTING','RUNNING','PAUSED','STOPPING')` |
| `replay_checkpoints` | `replay_id` | Phase, `window_end`, windows completed, events published, `updated_at` |
| `replay_progress` | `replay_id` | Per-partition latest processed `source_timestamp`; processed, inserted and duplicate counts; updated inside the consumer's batch transaction |
| `consumer_status` | `consumer_id` | Heartbeat fields (§6.4) |
| `ai_usage` | `(day, model)` | Requests and tokens per day per model (per-model caps, §11.8) |
| `ai_query_log` | `id` | Question (normalised form too), session, selected drivers, tool calls, answer, grounding result, tokens, latency, hashed IP; also serves as the answer cache (§11.8) |

### 8.3 Storage budget

- Car data for one race is roughly 400k–550k rows; the MVP session has 533,742 rows inside its session window (22 cars × 24,261). With the compact types above, expect very roughly 60–120 MB per race including indexes. **Measured (2026-11-30):** the full MVP race is 92 MB of telemetry (56 MB of data, 36 MB of indexes) and 93 MB for all tables (verification notes §10).
- Budget at most 350 MB of the 500 MB quota, typically 3 races. Provide an admin purge for a session's data, using batched deletes. Supabase measures the quota on average daily size, and the write-ahead log shares the 2 GB disk, so batch large writes and deletes.

### 8.4 Query rules

- Every telemetry query is bounded by session, driver, and a lap or a time window of at most 10 minutes.
- Responses are capped by `max_points` (default 2,000), with server-side LTTB downsampling beyond that. A lap is about 330 samples per driver, so lap views need no downsampling.
- Lists are paginated. Keep reads small: Supabase egress is 5 GB per month.

---

## 9. Analytics engine (deterministic Python, numpy)

### 9.1 Lap segmentation

Telemetry for lap N = samples with `date` in [`date_start(N)`, `date_start(N+1)`); for the final lap use `date_start + lap_duration`. Record each lap's sample count and largest gap between samples, ignoring placeholder samples (§5). A lap is telemetry-complete if its valid samples average at least 3.3 per second and no gap (including from the lap start and to the lap end) exceeds 2.5 s. These thresholds come from the Phase 0 measurements (`docs/verification-notes.md` §4); they exclude 10 of 976 laps in the MVP session.

### 9.2 Race periods

Derive SC, VSC and red-flag intervals from the session's race-control messages, using the texts verified in Phase 0, which differ by season: 2024–2025 use "VIRTUAL SAFETY CAR DEPLOYED / ENDING", 2026 uses "VSC DEPLOYED / ENDING"; Safety Cars use "SAFETY CAR DEPLOYED" and "SAFETY CAR IN THIS LAP" in all three seasons. Keep the texts in one per-season table.
- A period starts at its DEPLOYED message and ends at the first track-wide "TRACK CLEAR" (category `Flag`, flag `CLEAR`, scope `Track`) after its ending message ("SAFETY CAR IN THIS LAP" or the VSC ENDING text). In Phase 0 that matched the restart within about 12 s.
- A red-flag period starts at the RED flag and ends at the next "SESSION STARTED" (the restart). A TRACK CLEAR during the stoppage does not end it (verified on the 2024 Japanese GP).
- A VSC can end without an ENDING message: a following SAFETY CAR DEPLOYED or red flag closes it.
- Tests use real messages from fixtures, never texts recalled from memory. An unresolved end is stored as open, and affected laps are treated conservatively.

### 9.3 Clean-lap filter

Used everywhere unless the user asks otherwise. Every excluded lap carries its reasons. Excluded:
- lap 1;
- pit-out laps (`is_pit_out_lap`), and in-laps (the pit row's `lap_number`, verified in Phase 0 as the in-lap);
- laps overlapping an SC, VSC or red-flag period;
- laps with no `lap_duration`;
- telemetry-incomplete laps.

Laps slower than 107 % of the driver's clean-lap median are flagged as possible traffic or mistakes, not excluded.

### 9.4 Distance alignment (where time is lost)

- Distance within a lap: integrate speed over time (trapezoidal rule, km/h → m/s), then scale so the lap's total equals the reference lap's distance. The reference is the faster lap in the comparison.
- Resample both laps onto a common 10 m grid: linear interpolation for time, speed and throttle; previous sample (step) for brake and gear.
- Delta curve Δt(d) = t_A(d) − t_B(d). Time lost in a segment = Δt at its end minus Δt at its start.
- Braking zones, taken from the reference lap: a zone starts where brake goes 0 → 100 and ends at the speed minimum. Merge zones closer than 100 m. Number them in lap order ("Zone 1…N"). Straights are the segments between zones.
- Resolution: at about 3.7 Hz, one sample spans 20–25 m at 300 km/h, so braking-point differences under about 25 m are not meaningful. Results carry `resolution_m`. Integrated distance is approximate (no GPS is used). Both facts appear in the limitations.
- Turn numbers: OpenF1's `meetings.circuit_info_url` points to third-party (MultiViewer) circuit data listing each corner's number and distance along the lap (`length`, apparently in decimetres; 20 corners for Baku 2026). In Phase 5, check whether each braking zone's speed minimum lies close to a listed corner on the MVP session, and document the tolerance and the result. If it does, store the corner numbers and distances in a `circuit_corners` table loaded from that URL (don't commit the raw file: its licence is unknown) and label zones "Turn N"; otherwise keep "Zone N". Never invent turn numbers or corner names. **Checked 2026-11-30:** all 540 zone minima over 60 Baku laps fell within 50 m of a listed corner (verification notes §9), so zones are labelled from `circuit_corners`.

### 9.5 Metrics (with units)

- **Speed:** average, maximum, minimum per zone (km/h); speed traps from `laps`.
- **Throttle:** share of lap distance at full throttle (≥ 99 %, chosen from the observed distribution: verification notes §4); pick-up distance after each zone's speed minimum (m).
- **Braking:** onset distance per zone (m), braking duration (s) and distance (m), number of braking events.
- **Gear and RPM:** gear usage by distance, minimum gear per zone, RPM distribution per gear, maximum RPM.
- **Lap performance:** lap and sector deltas (s); consistency (standard deviation and MAD of clean laps); stint degradation (Theil–Sen slope of clean-lap time vs. lap number within a stint). Degradation is confounded by fuel burn-off, and fuel load is not in the data, so always say so.

### 9.6 Driver comparison

- Lap selection modes: `fastest_clean` (default), `same_lap` (same lap numbers, so similar fuel load), `median_clean` (over a lap range).
- Output: the laps compared and why; lap and sector deltas; per-segment time deltas with the biggest losses and gains; per-zone deltas in braking onset, braking duration, minimum speed and throttle pick-up; conditions per lap (compound and tyre age from stints, track temperature from weather); and `limitations`.
- `limitations` always includes sampling resolution, brake on/off only, no fuel data, and approximate distance. Add case-specific items: different compounds or tyre ages, a nearby SC period, traffic unknown.

### 9.7 Race-event analysis

For each race period: per-driver median clean-lap time over N laps before vs. N laps after (default N = 3), excluding laps inside the period and the restart lap; pit stops made during the period. State that pace changes can also reflect tyres, fuel and strategy.

### 9.8 Tests

Synthetic traces with hand-computable answers (known distances, known braking onsets), plus fixture laps whose expected values were checked by hand and documented next to the test.

---

## 10. Anomaly detection

Runs per session after ingestion, through the CLI `python -m app.anomaly_detection.run --session <key>` or the admin endpoint `POST /api/admin/anomalies/run`. It processes one driver at a time to bound memory, records each run in `anomaly_runs`, and replaces earlier results for the same session and method version.

| Method | Baseline | Flag when |
|---|---|---|
| Lap-time outlier | The driver's clean laps | Robust z = 0.6745 × (x − median) / MAD exceeds 3.5 in absolute value (Iglewicz–Hoaglin cut-off) |
| Speed deficit | The driver's median distance-aligned speed profile over clean laps | Speed below the profile by robust z > 3.5 for at least 100 m continuously |
| Braking-onset shift | The driver's median onset for that zone | Robust z > 3.5 and shift > `resolution_m` |
| RPM per gear | The driver's RPM distribution in that gear | Robust z > 5 sustained for at least 3 samples |
| Throttle irregularity | The driver's median count per lap of lift-and-reapply events outside braking zones | Robust z > 3.5 |

- Severity by robust-z band: 3.5–5 low, 5–8 medium, above 8 high (documented as a heuristic).
- Laps in SC/VSC/red periods, pit in- and out-laps, and lap 1 are excluded or labelled with their context.
- Every anomaly stores driver, session, lap / time / distance range, type, observed value, baseline, severity, method and version, context, and an explanation generated from a template using the numbers (no LLM).
- Placeholder samples (§5) are missing data, never anomalies.
- The wording is always "unusual telemetry pattern", never "fault" or "failure".
- Implementation rules (Phase 6, method version 1.0):
  - When the MAD is 0, the scale falls back to 1.253314 × the mean absolute deviation; when that is 0 too, nothing is flagged.
  - Only clean laps are analysed, and a driver needs at least 5 of them; skipped drivers are listed with the reason in the run's summary.
  - Speed profiles are compared on the 10 m distance grid of §9.4, each lap aligned to the driver's fastest clean lap. The pointwise MAD is floored at 1 km/h, because speeds are whole km/h.
  - A lift-and-reapply event goes from ≥ 99 % throttle to below 80 % and back to ≥ 99 % with no braking in between, and its lowest point is more than 50 m outside every braking zone.
  - Each anomaly's context holds the tyre compound and age, track temperature, lap flags, zone and position on the lap, and the threshold. For distance-based types it also holds the lap's speed against the driver's median over the anomaly ±100 m.
  - RPM per gear ignores braking samples: brake on, or slowing faster than 60 km/h per second. OpenF1's gear reading lags the downshifts, and the brake reading can miss a stop (verification notes §3.7a).
  - For counts (lift-and-reapply events), the scale is floored at one event, so a lap needs at least 4 more events than the driver's median.
  - Each anomaly's context names the lap's race situation (lap 2, the first lap after an SC/VSC/red flag, the driver's final lap), and its explanation adds a sentence about it.
  - `anomaly_runs.summary` records what a run covered. A unique index allows one RUNNING run per session (409 otherwise). A run still RUNNING after 30 minutes counts as interrupted.

---

## 11. AI Race Engineer assistant

### 11.1 Surface

Gemini API on the free tier, through Google's official `google-genai` Python SDK, with function calling. The loop runs in FastAPI as a manual loop: turn off the SDK's automatic function calling, so the backend validates arguments, runs the tools, records evidence and enforces limits itself.

Before writing this code, read the current Gemini API docs. Google now documents an Interactions API alongside the older generateContent API (labelled legacy). Use whichever the docs recommend for function calling at implementation time; if it offers server-side conversation storage, turn it off and keep the history on our side.

**Decided in Phase 7 (docs read 2026-11-30):**
- **API:** the Interactions API, generally available since June 2026 and recommended by Google, through `google-genai` 3.6.1. Stateless: `store=false`, with the history kept by the backend.
- **SDK retries off:** `interactions.create` otherwise retries 408/409/429/5xx four times, which would breach the no-retry-loop rule.
- **Tool arguments:** the session is not a tool argument; it comes from the request. Drivers are numbers, acronyms or names, resolved through the roster.
- **Answer cache:** only answers whose grounding is verified are cached, and only of the current `answer_version`, which changes with the prompt or a tool's result format.
- **Overload:** a 503 or a 30 s timeout hands the question to the other model once, and that model is skipped for 5 minutes.
- **No signed deltas:** comparison results name the driver ahead, because a model reversed a signed delta in a live test.

### 11.2 Request settings

- Primary model from `GEMINI_MODEL`, default `gemini-3.8-flash` (about 20 requests/day on the free tier). Fallback model from `GEMINI_FALLBACK_MODEL`, default `gemini-3.5-flash-lite` (about 500 requests/day). The backend uses the primary until its daily cap (§11.8) is reached or it returns a daily-quota 429, then switches to the fallback until the daily reset. Each response records which model answered, and the UI shows a small note when the fallback answered. Before building, confirm on the pricing page that both are still free, and read the project's real limits on the AI Studio rate-limit page. `gemini-4-hydrogen` is the other free model worth comparing in the golden-question eval. Never use a model whose free tier says "Not available".
- API key from `GEMINI_API_KEY`, created in a Google AI Studio project with no billing account. The Google AI Pro subscription does not cover API calls (§2).
- Thinking: Gemini 3 and later models use `thinking_level` (sending `thinking_budget` as well is an error). Default to a low level (`GEMINI_THINKING_LEVEL`), because the tools do the analysis, and raise it only if the eval shows a gain.
- Function calling mode AUTO. Declarations use JSON schemas with `required` lists and enums for categorical arguments. Validate every call's arguments with Pydantic before running it; invalid arguments get an error result, not an exception.
- Parallel function calls: run them concurrently and send all results back in the next request, each matched to its call (by `id` where provided).
- Thought signatures: append the model's full response content unchanged to the history before sending function results. Never merge, split or rebuild parts; signatures are required for function calling on Gemini 3 and later models.
- Request budget: free-tier limits are per project and per day, so aim for 2 model calls per question (tools, then answer) and allow at most 4. The system prompt asks the model to request all the tools it needs in one turn.
- Quota errors (429 / `RESOURCE_EXHAUSTED`): never retry in a loop. For a per-minute limit, wait once using the retry delay if the error gives one. For daily exhaustion of the primary, switch to the fallback model. If the fallback is exhausted too, return "AI quota reached for today; it resets at midnight Pacific time (about 12:30–1:30 PM IST)".
- Blocked or empty responses: check the finish reason before reading text, and show a clear message.
- Log token usage (`usage_metadata`) for every call and store totals in `ai_query_log`.
- Don't rely on context caching (not part of the free tier). Keep the system prompt and declarations compact.

### 11.3 Context

- The frontend sends `session_key` (and optionally selected drivers or laps). Questions are single-turn in the MVP.
- The backend builds a compact session-context block: session name, year and circuit; driver roster (number, acronym, name, team); lap count; race periods; available data; known limitations (§21).
- "Driver 1", "VER" or "Verstappen" resolve through the roster. If a reference is ambiguous, the model asks a short clarifying question instead of guessing.
- `intent` is recorded from the tools the model selects (for example `compare_drivers` → `driver_comparison`; no tool → `general`). There is no separate intent classifier.

### 11.4 Tools

Each tool has Pydantic arguments, a JSON-schema function declaration, and a compact JSON result (aim for under about 2k tokens) containing the metrics, `evidence` (laps, timestamps, distances), `limitations` and `data_used` (row counts). Tools call the analytics services; logic is never duplicated.

| Tool | Arguments |
|---|---|
| `get_lap_times` | session, drivers, clean_only |
| `compare_drivers` | session, driver_a, driver_b, lap_selection (mode, lap numbers) |
| `analyze_lap` | session, driver, lap |
| `analyze_speed`, `analyze_braking`, `analyze_throttle`, `analyze_rpm` | session, driver, up to 5 laps or a lap range, optional comparison driver |
| `get_anomalies` | session, optional driver, lap, types (reads stored results; says if detection hasn't run) |
| `analyze_race_event` | session, optional period type or index, drivers |
| `lookup_knowledge` | topic (enum, §11.4a) |

### 11.4a Domain knowledge (curated, no vector database)

Telemetry says what happened; domain knowledge helps the model say what it could mean and what else to check.
- Short curated Markdown files in `backend/app/ai/knowledge/`, one per topic:
  - `tyres`: compounds, degradation, graining and overheating, tyre age, undercut and overcut.
  - `race_control`: flags, SC and VSC procedures, the 2026 message texts.
  - `vehicle_dynamics`: how throttle, brake, speed, gear and RPM relate; traction, engine braking, drag and slipstream.
  - `weather_and_track`: temperature, wind, track evolution.
  - `pit_strategy`: pit loss, stint length, one- vs two-stop.
  - `regulations_2026`: the rules that change how the data reads, e.g. no DRS, active aero, new power units.
  - `data_limitations`: §21.
- Each file stays under about 800 tokens and lists its sources (FIA documents for the season, Formula 1's glossary and technical explainers, Pirelli), the season it applies to, and the date it was last reviewed. It contains no numbers that could be mistaken for measurements.
- The `lookup_knowledge(topic)` tool returns one file. The model can request it alongside data tools in the same turn, so it costs no extra model call.
- Knowledge is context, not proof: it can support a possible explanation, never a measured claim.
- Deferred, not in the MVP: team radio (OpenF1 provides audio only; transcription would need another service), historical benchmarks from other seasons, and full regulation documents.

### 11.5 System prompt rules

- Answer the question first, concisely.
- Request every tool you need in a single turn where possible.
- Every number comes from a tool result. Cite the driver and lap (and zone or distance) for each claim.
- Label evidence: **Observed** (measured by a tool), **Correlated** (other data that coincides, e.g. tyre age or a Safety Car), **Possible explanation** (hedged; may draw on `lookup_knowledge`), and **Confirmed** (only when the data establishes it, which is rare).
- Include the limitations that matter for the question. If evidence is missing, say so.
- Never name a corner or turn number unless a tool returned it. No mechanical diagnosis. The data is historical replay.

### 11.6 Response contract

`POST /api/ai/query` returns `answer_markdown`, `intent`, `tool_calls` (name, arguments, result, duration, `is_error`), `evidence`, `limitations`, `grounding` (`verified`, `unverified_numbers`), `usage`, `model`, `fallback_used` and `cached` (with the original date when served from the cache). The UI builds the evidence panel from `tool_calls` and `evidence`, not from the answer text.

### 11.7 Grounding check

- Extract the numbers from the answer (with units, percentages, signed deltas, lap times like 1:31.743).
- Each must match a value in the tool results within rounding tolerance, or be a lap, driver or zone number or a year present in the context.
- If any don't match, regenerate once with a note listing the unverified numbers (this uses one more request; `AI_GROUNDING_RETRY` can turn it off). If they still don't match, return the answer with `verified: false`, and the UI shows a warning badge.

### 11.8 Quota and abuse controls

- Per-IP cap: default 5 questions per hour (`AI_PER_IP_HOURLY_CAP`), kept in memory, so uvicorn runs one worker. The client IP comes from the `X-Forwarded-For` header set by the host's proxy.
- Per-model daily request caps in `ai_usage`: `AI_PRIMARY_DAILY_REQUEST_CAP` (default 16, leaving 4 of the primary's 20 for the eval and retries) and `AI_FALLBACK_DAILY_REQUEST_CAP` (default 400 of about 500). Set both from the project's real limits on the AI Studio rate-limit page. A question that would exceed the primary's cap goes to the fallback.
- Questions are limited to 500 characters.
- Answer cache: the same normalised question for the same session and drivers returns the stored answer from `ai_query_log` for 7 days, marked as cached with its date. Cached answers use no quota.
- Saved examples: the example questions in the UI come with answers saved from earlier real runs, labelled with their date, so the page stays useful when the daily quota is used up.
- Free-tier notice in the UI: "Questions are sent to Google's Gemini API free tier, and Google may use them to improve its products. Don't enter personal information."
- Cost: $0. Never link billing to the Gemini project.

### 11.9 Tests and eval

- Unit tests: tool argument validation; tool outputs on fixtures; loop mechanics with a stubbed client (function-call round trip, parallel calls, invalid arguments, quota errors, blocked responses, the call cap, history kept unchanged); the grounding checker; the answer cache; switching to the fallback model; the knowledge tool.
- Golden-question eval: 10–20 questions, including persona and out-of-scope questions with expected tools and checkable facts. It runs against the free tier and uses quota, so run it in small batches (across days if needed) and record the results (pass rate, calls per question) in the docs. Compare `gemini-3.8-flash`, `gemini-4-hydrogen` and the fallback `gemini-3.5-flash-lite` with it before fixing the defaults; the fallback will answer most questions on busy days, so its pass rate matters.

---

## 12. Backend API

**Public**

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | `{status, db, consumer: {alive, last_poll_age_s, broker_connected}, producer: {alive, last_heartbeat_age_s, state}}`; runs `SELECT 1`. Returns 200 when the API and database are fine even if the consumer or producer is degraded (for example, Aiven is powered off), so the host doesn't restart-loop |
| GET | `/api/sessions`, `/api/sessions/{key}` | |
| GET | `/api/sessions/{key}/drivers` | |
| GET | `/api/sessions/{key}/laps` | `driver_number`, `clean_only`; excluded laps carry their reasons |
| GET | `/api/sessions/{key}/state` | `lap` or `at` (a replay-clock instant; neither: the last lap). The race at that moment: lap of total, race time, track status with the latest race-control message, weather, fastest lap so far, and the running order derived from lap times (gaps, tyre and age, stops, retired), with the provenance of the order, track status and weather. Lap 0 and an empty order before the first lap is complete |
| GET | `/api/sessions/{key}/race-progress` | Per car, per lap: position and seconds behind the leader (laps behind when lapped), plus tyre stints; stops at the laps stored so far. Derived from lap times, with the official final position and status |
| GET | `/api/sessions/{key}/sectors` | Per car: best and median of sectors 1-3 over its representative laps, laps used and top speed; the field's best per sector. Official sector times |
| GET | `/api/sessions/{key}/story` | The race's key moments by lap (start, Safety Car and VSC, red flag, retirements, penalties, fastest lap, finish), each with the cars involved and its provenance |
| GET | `/api/sessions/{key}/takeaways` | `persona` (`fan` default or `engineer`). A few plain sentences about the race, each with evidence (a lap and cars) the dashboard can follow, and its provenance |
| GET | `/api/telemetry` | `session_key`, `driver_number`, and `lap_number` or `start`/`end` (≤ 10 min); `until` (replay clock); `max_points` |
| GET | `/api/analytics/driver-comparison` | `session_key`, `driver_a`, `driver_b`, `mode`, `laps` |
| GET | `/api/analytics/lap-analysis` | `session_key`, `driver_number`, `lap_number` |
| GET | `/api/analytics/race-events` | `session_key` |
| GET | `/api/anomalies` | Filters (driver, lap, type, severity), pagination, order by time or severity; `latest_run` and `last_completed_run` |
| GET | `/api/anomalies/{anomaly_id}` | One anomaly with its speed segment (the list leaves it out) |
| GET | `/api/replay/status` | Producer state (from `producer_status` and `producer_runs`), checkpoint, `replay_progress`, consumer heartbeat and lag |
| POST | `/api/ai/query` | `{session_key, question, drivers?, laps?, persona?, page?, at_lap?}`: `persona` `fan` (default) or `engineer` sets the answer style; `page` and `at_lap` tell the model what the user is looking at. Rate-limited and cached per persona (§11.8) |
| GET | `/api/ai/examples` | `session_key`, `persona`. The persona's example questions, each with its latest verified answer for the current prompt version, or `saved: null` |

**Admin (JWT)**

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | → `{access_token, expires_in}` |
| POST | `/api/producer/start`, `/api/producer/pause`, `/api/producer/resume`, `/api/producer/stop` | Inserts a command; 202 `{command_id}`; 503 if the producer worker is offline |
| GET | `/api/producer/status`, `/api/producer/runs`, `/api/producer/commands/{id}` | Command result includes `replay_id` and effective speed, or the rejection reason |
| POST | `/api/admin/anomalies/run` | |
| DELETE | `/api/admin/sessions/{key}` | Purges a session's data |

**Conventions:** Pydantic request and response models; error envelope `{"error": {"code", "message", "details"}}`; status codes 422 (validation), 401/403 (auth), 404, 409 (a replay is already active), 429 (rate limit or AI quota), 503 (producer offline or LLM unavailable); CORS allow-list from `CORS_ORIGINS`; request logging (method, path, status, duration, request ID); OpenAPI docs at `/docs`.

---

## 13. Frontend

| Page | Content |
|---|---|
| Overview | Session picker (sessions in the database), circuit and date, driver roster with team colours, session stats as KPI cards (laps, race periods, data coverage, anomalies found), pipeline status (API, consumer, producer, Kafka) with status badges |
| Replay / Telemetry | Banner "Historical replay — not live data"; run status; producer checkpoint vs. persisted progress; consumer lag; inserted vs. duplicate counts; charts for speed, RPM, throttle, brake, gear and DRS up to the replay clock (polling every 2 s during a run; the DRS chart says "DRS not used in 2026" when the session has none); a lap selector otherwise |
| Driver Comparison | Two drivers and a lap mode; delta time vs. distance; overlaid speed, throttle and brake vs. distance with zone markers; sector and segment delta table; conditions; limitations |
| Lap Analysis | Lap-time trend with excluded laps marked (reason on hover), stints coloured by compound, sector bars, telemetry for a selected lap |
| Anomalies | Filterable list; detail view with the trace segment against its baseline |
| AI Race Engineer | A panel docked on the right of every page (opened from a header button, collapsible), plus a full-page view: question box, example questions with saved answers, answer with evidence labels, evidence panel (tool calls and metric tables), limitations, grounding badge, cached-answer and fallback-model labels, quota messages, free-tier notice (§11.8). The panel knows the page's context (session, selected drivers and laps) |
| Producer Control (admin) | Login; producer online/offline (controls disabled when offline); session, mode, speed (shows the effective speed), driver subset; start, pause, resume, stop; command results; progress; errors; run history |

Requirements:
- Visual design: a polished product with its own F1 identity. The layout pattern (KPI cards next to a docked assistant) may borrow from fleet and telemetry dashboards, but never copy another product's look or branding.
- Loading, empty and error states everywhere. If the first request is slow, show "Waking up the backend (free hosting, up to about a minute)".
- Units: km/h, rpm, %, s, m; lap times as m:ss.sss.
- Team colours from OpenF1; when both drivers are from the same team, the second uses a dashed line.
- Charts never exceed 2,000 points. Accessible labels and keyboard navigation.
- TanStack Query for server state. `VITE_API_BASE_URL` is the only build-time variable. The admin token stays in memory (or sessionStorage), never in source.

---

## 14. Security, reliability, observability

**Environment variables**

| App | Variables |
|---|---|
| Producer | `OPENF1_BASE_URL`, `KAFKA_BOOTSTRAP_SERVERS`, `KAFKA_SECURITY_PROTOCOL`, `KAFKA_SASL_MECHANISM`, `KAFKA_SASL_USERNAME`, `KAFKA_SASL_PASSWORD`, `KAFKA_SSL_CA_PEM`, `KAFKA_TOPIC_TELEMETRY`, `KAFKA_TOPIC_REFERENCE`, `DATABASE_URL`, `PRODUCER_ID`, `FETCH_WINDOW_SECONDS`, `MAX_PUBLISH_MSGS_PER_S` |
| Backend | `DATABASE_URL`, the `KAFKA_*` variables above plus `KAFKA_CONSUMER_GROUP` and `KAFKA_TOPIC_DLQ`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `CORS_ORIGINS`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GEMINI_THINKING_LEVEL`, `AI_PRIMARY_DAILY_REQUEST_CAP`, `AI_FALLBACK_DAILY_REQUEST_CAP`, `AI_PER_IP_HOURLY_CAP`, `AI_GROUNDING_RETRY`, `CLIENT_IP_HEADER` (the header carrying the visitor's IP behind a proxy: `True-Client-IP` on Render; unset locally; `X-Forwarded-For` is never trusted because Render appends to it), `PORT` |
| Frontend | `VITE_API_BASE_URL` |

**Security:** one admin account (Argon2id password hash with OWASP's minimum parameters, 19 MiB and 2 iterations, verified one at a time on the 512 MB host; HS256 JWT with 1 h expiry, HS256 only, `exp`/`iat`/`sub` required, `JWT_SECRET` at least 32 characters; login limited to 5 attempts per minute per IP; admin routes answer 503 until both secrets are set); CORS allow-list; validated inputs; bounded queries; redacted logs. The browser never talks to Supabase, Kafka, the producer or Gemini directly.

**Reliability:** bounded retries for OpenF1, Kafka, the database and Gemini (no infinite loops); idempotent writes; offsets committed after the database commit; DLQ; checkpoints and resume; expiring producer commands; a crashed process exits and is restarted.

**Observability:** structured JSON logs (replay ID, window, partition/offset, batch sizes, durations, errors); status tables; `/health`; `/api/replay/status`. No Prometheus or Grafana.

---

## 15. Local development and CI

- `docker-compose.yml` services: `kafka` (`apache/kafka`, KRaft single node, with an internal listener for containers and an external listener on `127.0.0.1:9092` for the host), `kafka-init` (creates topics), `postgres` (profile `localdb`), `producer` (`worker` mode), `api`, `consumer` (same backend image as `api`, different command), `frontend`.
- Health checks for Kafka and Postgres; `depends_on` with `condition: service_healthy`; the producer and consumer wait until their topics exist. A running Kafka container is not necessarily ready to accept messages.
- The `producer` image can also run in `run` mode with cloud settings (Aiven + Supabase) for laptop backfills (§16).
- Task runner `scripts/dev.py` (standard-library Python, so it works on Windows without `make`) with commands `up`, `down`, `migrate`, `fixtures`, `test`, `e2e`, `backfill`.
- On Windows, run the Python services and their tests inside Docker (`docker compose run --rm …`), as CI does. Windows Smart App Control blocks some native library files: in a test on 2026-11-29 it blocked psycopg's binary driver. The frontend can run natively with Node.
- GitHub Actions (`.github/workflows/tests.yml`): producer unit tests; backend unit tests; backend integration tests against Postgres and Kafka service containers; frontend lint, type-check, tests and build; a build of the combined Render image to catch dependency conflicts. CI makes no external calls (no OpenF1, Supabase or Gemini).

---

## 16. Cloud deployment ($0, no payment card)

| Component | Host | Setup |
|---|---|---|
| Frontend | Vercel (Hobby) | Static Vite build; `VITE_API_BASE_URL` |
| API + consumer + producer | Render free web service, Singapore | `deploy/render/Dockerfile` (backend and producer code); start command `scripts/start-render.sh`; health check `/health` |
| Kafka | Aiven free tier, region group nearest Render | Create topics; SASL users; CA certificate into env vars |
| Database | Supabase free, Singapore | Session-pooler connection string; run migrations |
| LLM | Gemini API free tier | API key from a Google AI Studio project with no billing |
| Keep-alive | cron-job.org | `GET` Render `/health` every 10 min |

- `scripts/start-render.sh` (bash) starts the consumer worker, the producer worker and uvicorn as three processes and exits as soon as any one exits (`wait -n`), so Render restarts the container. This is a documented free-tier compromise: Render background workers are not free. Locally, they run as separate services.
- Memory: the three processes share 512 MB. A stand-in test on 2026-11-29 (the same libraries, two prefetched windows, capped librdkafka queues; run on Windows with Python 3.11, without the database driver) peaked at about 205 MB in total. **Measured in the Phase 3 fit test** (2026-11-29: the real combined image under `--memory=512m --memory-swap=512m --cpus=0.1`, full 22-car grid at 1× and 3×): **peak 152 MiB**, median 145 MiB, no restarts. Keep the processes lean (no pandas; one uvicorn worker; at most two fetch windows; the librdkafka caps in §6.3 and §6.4). If it doesn't fit, run the producer on your laptop instead; dashboard control still works because commands go through the database.
- CPU: the 0.1 CPU is shared too. The stand-in test measured about 45 µs of CPU per message for producer plus consumer, before database writes. **Measured in the fit test**, with validation and database writes included: a full grid at 1× used a median 29 % of the allowance (p90 36 %), and at 3× (2.99× effective) a median 70 % (p90 88 %). The consumer kept up both times (persisted equalled published within 1 s of each replay's end). CPU, not memory, is the binding resource, and Render's CPUs may be slower than the test machine. If lag builds at 3×, use 1× for a full grid or a driver subset at 3×. Startup to healthy took 50 s at 0.1 CPU. If a cloud backfill of a full race is too slow, run it from your laptop (`python scripts/dev.py backfill` with Aiven and Supabase settings); the Render consumer persists the events either way.
- Keep-alive pings use cron-job.org, not GitHub Actions schedules (they can run late and can be disabled after 60 days without repository activity) and not Render cron jobs (paid). The 10-minute ping keeps Render awake, and its `SELECT 1` keeps Supabase active.
- Render's 750 free hours cover this one service only. Don't create a second free Render service.
- Not used: hosts that need a payment card even for their free plan (Koyeb reportedly does).
- Every free tier here stops or throttles at its limits instead of charging, as long as no payment method is added: Render suspends, Supabase restricts, Aiven throttles, Gemini returns 429.
- `docs/deployment.md` documents both modes: local Docker Compose (the reference environment, used for the end-to-end test) and the free cloud demo, with every limit from §2, the Aiven power-on runbook (§6.7) and the laptop backfill steps.

---

## 17. Testing requirements

**Producer:** rate limiting and retries (429 with `Retry-After`, 5xx, timeouts, 401/403 pause); normalisation (missing vs. zero, out-of-range and placeholder flags, timestamps without fractional seconds); fetching only inside the session window; race-control event IDs stable across text variants; event-ID determinism; window boundaries (no gaps or duplicates); the checkpoint advances only after confirmed delivery; state transitions; the single-active-run guard; resume from a checkpoint; command queue (claim with `SKIP LOCKED`, reject when a run is active, expire stale commands); heartbeat.

**Consumer:** valid events persisted; invalid events sent to the DLQ; duplicate delivery creates no duplicate rows; a crash after the database commit but before the offset commit reprocesses without duplicates; telemetry that arrives before its session or driver is handled by stubs; batch bisection; offsets committed only after the database commit; `replay_progress` counts are correct.

**API:** endpoint contracts; 401/403 on admin routes; 503 when the producer worker is offline; 429 limits; bounded queries; downsampling.

**Analytics and anomalies:** synthetic and fixture-based expected values (§9.8); per-season SC/VSC texts and period ends; pit-lane passes not counted as stops; placeholders treated as missing.

**AI:** see §11.9.

**Frontend:** dashboard rendering; driver selection; charts with data; producer controls (admin flow, offline state); AI chat (evidence panel, cached answers, quota messages, errors); loading, empty and error states.

**End-to-end acceptance** (local Compose, real OpenF1 and the real Gemini API free tier):
1. Select the MVP session.
2. From the dashboard, start a backfill replay for a 2-driver subset.
3. The producer claims the command, fetches, normalises and publishes; checkpoints advance.
4. The consumer validates and persists; `replay_progress` matches the published counts.
5. The API returns stored telemetry; the dashboard shows it.
6. Re-run the same replay: zero new rows, all counted as duplicates.
7. Ask the AI assistant a comparison question: tools are called, the numbers pass the grounding check, and the evidence panel shows the tool results. Ask it again: the cached answer is returned without using quota.

Record the run (date, session, counts, timings, sample answer) in `docs/e2e-results.md`.

---

## 18. Repository structure and documentation

```
F1-Telemetry-Intelligence/
├── producer/
│   ├── app/
│   │   ├── main.py              # entry point: `worker` (poll commands) and `run` (one replay) modes
│   │   ├── config.py
│   │   ├── openf1_client.py     # httpx, rate limiter, retries
│   │   ├── fetcher.py           # reference data + windowed car_data, prefetch
│   │   ├── normalizer.py
│   │   ├── events.py            # envelope models, event_id
│   │   ├── kafka_producer.py    # delivery callbacks, flush, rate cap
│   │   ├── replay_engine.py     # pacing, windows, state machine
│   │   ├── run_repository.py    # producer_runs, replay_checkpoints
│   │   └── command_queue.py     # producer_commands, producer_status heartbeat
│   ├── tests/   requirements.txt   Dockerfile   .dockerignore   .env.example   README.md
├── backend/
│   ├── app/
│   │   ├── main.py   config.py
│   │   ├── controllers/         # sessions, telemetry, analytics, anomalies, ai, producer, auth, admin, health
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── schemas/             # Pydantic API models + event envelope
│   │   ├── database/            # pool.py, migrate.py
│   │   ├── kafka/               # config, consumer_worker (entry point), message_handler, event_validator, dlq, heartbeat
│   │   ├── analytics/           # laps (segmentation, clean filter), race_periods, distance (alignment, zones),
│   │   │                        # speed, braking, throttle, rpm, lap_performance, comparison, race_events, downsample
│   │   ├── anomaly_detection/   # methods.py, detector.py, run.py (CLI)
│   │   ├── ai/                  # llm_client (google-genai, primary + fallback), agent_loop, context, prompts,
│   │   │                        # grounding, rate_limit, answer_cache, tools/, knowledge/ (curated .md topics)
│   │   ├── auth/                # jwt, passwords
│   │   └── utils/               # logging_config, timestamps, errors
│   ├── migrations/   tests/{unit,integration,api}/   requirements.txt   Dockerfile   .dockerignore   .env.example   README.md
├── frontend/
│   ├── src/{api,components,pages,hooks,types,utils}/   App.tsx   main.tsx   index.css
│   ├── tests/   package.json   vite.config.ts   tsconfig.json   Dockerfile   .dockerignore   .env.example   README.md
├── contracts/events/            # shared sample events (producer + backend tests)
├── fixtures/openf1/<session_key>/
├── deploy/render/Dockerfile     # combined image: backend + producer
├── scripts/                     # dev.py (task runner), start-render.sh, record_fixtures.py
├── infrastructure/kafka/        # topics.md, broker-config.md
├── docs/                        # see below
├── .github/workflows/tests.yml
├── docker-compose.yml   .gitignore   .dockerignore   .env.example   CHALLENGES.md   README.md
```

Removed from v1, and why: `backend/app/models/` (no ORM: Pydantic schemas plus SQL rows), `anomaly_detection/anomaly_service.py` (duplicated `services/anomaly_service.py`), `ai/intent_router.py` (intent comes from tool selection). File names are guidance; keep the responsibilities.

The tree's root is this repository (currently named `F1-BUDDY`). Build in it; don't create a nested `F1-Telemetry-Intelligence/` folder.

**Documentation**
- `README.md`: overview, problem statement, features, architecture diagram, stack, data flow, screenshots, local setup, environment variables, Docker, deployment, testing, limitations (§21), OpenF1 credit, the $0 setup.
- `docs/`: `architecture.md`, `data-flow.md` (one event's journey from OpenF1 to the AI answer), `kafka-design.md`, `database-schema.md`, `api-documentation.md` (points to `/docs`), `deployment.md` (both modes, runbooks, laptop backfill), `design-decisions.md` (decision records, including the free-tier compromises), `verification-notes.md`, `e2e-results.md`.
- `CHALLENGES.md`: only problems actually encountered.

---

## 19. Implementation phases

| Phase | Work | Exit criteria |
|---|---|---|
| 0. Verify and choose | Re-check the §2 facts the design depends on (including which Gemini models are free and the project's limits); pick the MVP session; record fixtures; write `docs/verification-notes.md`. No app code | **Done 2026-11-29:** session 11377 chosen; fixtures recorded; notes written |
| 1. Foundations | Repo skeleton; Compose (Kafka, topic init, local Postgres); env templates; migrations and runner; envelope and contract samples; CI skeleton | **Done 2026-11-29:** `python scripts/dev.py up` healthy; migrations apply; CI green |
| 2. Producer | OpenF1 client; normaliser; reference and windowed publishing; delivery-confirmed checkpoints; state machine; command queue and heartbeat; `run` mode | **Done 2026-11-29:** 2 drivers × 10 min replayed into local Kafka (started through a command) and checked with a console consumer; tests green |
| 3. Consumer | Worker; validation; DLQ; stubs; idempotent bulk writes; manual commits; progress and heartbeat | **Done 2026-11-30** (fit test: peak 152 MiB, consumer kept up at 1× and 3×; see verification notes §8). Duplicate and crash-recovery tests pass; row counts match published counts; Render-fit test passes: API, consumer and producer in one container under `docker run --memory=512m --cpus=0.1`, replaying a full grid at 1× and 3×, with peak memory under 400 MB (`docker stats`) and the consumer keeping up |
| 4. Walking skeleton | Sessions, drivers, laps, telemetry and replay-status endpoints; a minimal page (session picker, one speed chart, pipeline status) | **Done 2026-11-30:** OpenF1 → Kafka → DB → API → chart works locally (headless-browser check; docs/screenshots/phase4-overview.png) |
| 5. Analytics | Segmentation; race periods; clean-lap filter; distance alignment and zones; turn-number check against circuit data (§9.4); metrics; comparison; race events; endpoints | **Done 2026-11-30:** tests with documented expected values; turn-number check result recorded (verification notes §9) |
| 6. Anomalies | Methods; CLI; admin endpoint; list endpoint | Tests; 5 anomalies on the MVP session checked by hand |
| 7. AI assistant | Tools; loop; context; grounding; quota controls with primary and fallback models; answer cache; curated knowledge topics and `lookup_knowledge`; logging | Stubbed-loop tests pass; golden eval run within the free quota and recorded for both models |
| 8. Frontend | All pages; admin login; producer controls | Frontend tests; every page on real APIs |
| 9. Cloud deployment | Vercel, Render (three processes), Aiven, Supabase, Gemini key; keep-alive ping; deployment docs | Live URLs; peak memory measured and recorded; Aiven power-on runbook and laptop backfill tried once |
| 10. Final verification | Definition of done (§20); docs and `CHALLENGES.md` complete | All checks pass |

---

## 20. Definition of done

- OpenF1 data for the MVP session is fetched, normalised and published to Kafka, locally and on Aiven.
- The consumer validates and persists it; duplicate delivery and replays create no duplicate rows (tests, plus a recorded manual re-run).
- The producer checkpoint advances only after confirmed delivery, and consumer offsets are committed only after the database commit (tests).
- Replays can be started, paused, resumed and stopped from the dashboard through the command queue.
- FastAPI serves bounded, real stored data; charts never exceed 2,000 points.
- Distance-aligned comparisons work for any two drivers, with their limitations listed.
- Anomalies carry method, baseline, severity and context.
- The AI assistant answers through tools; numbers pass the grounding check on the golden set (pass rate reported); the evidence panel renders tool outputs; quota, cache and abuse controls are active.
- The full pipeline runs locally with Docker Compose, and the free cloud demo is deployed within the documented limits.
- Everything runs at $0: no payment card or billing account is attached to any service.
- Documentation matches the implementation, including limitations and free-tier compromises.

---

## 21. Known data limitations

State these in the README, in the AI system prompt and wherever results are shown:
- Car data is sampled at about 3.7 Hz, so braking points are resolvable only to roughly 20–25 m at high speed.
- Brake is on/off (0 or 100). There is no brake pressure, so "braking harder" can't be measured.
- There is no fuel-load data, so pace and degradation comparisons are confounded by fuel burn-off.
- Lap distance comes from integrated speed, not GPS. It is approximate and rescaled per lap.
- Tyre compound and age come from stint data. Traffic and car damage are not in the data.
- Lap boundaries come from timing data and telemetry from a separate feed, so alignment is approximate to about one sample.
- OpenF1 is an unofficial source, and its data can contain gaps or errors. Placeholder values (e.g. brake and throttle 104) are treated as missing.
- 2026 cars have no DRS, so the DRS channel is empty for 2026 sessions.
