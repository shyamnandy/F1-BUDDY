# Backend

FastAPI, the Kafka consumer, and the database migrations. The analytics, anomaly detection and AI assistant come in later phases. Plain SQL through psycopg 3 (no ORM), with Pydantic v2 for every boundary.

## Processes

| Command | What it does |
|---|---|
| `python -m app.kafka.consumer_worker` | Consumes `f1.telemetry.raw` and `f1.session.reference` and writes them to Postgres |
| `uvicorn app.main:app --workers 1` | The API. Today it serves `GET /health`; Phase 4 adds the data endpoints |
| `python -m app.database.migrate` | Applies `migrations/NNNN_*.sql` in order, once each |

On Render all three run in one container ([deploy/render/Dockerfile](../deploy/render/Dockerfile), [scripts/start-render.sh](../scripts/start-render.sh)). In Docker Compose they're separate services.

## The consumer (spec §6.4)

1. Polls up to 500 messages or 1 s, then validates each one against the event envelope ([app/schemas/events.py](app/schemas/events.py)). Invalid messages go to `f1.dlq` with headers: `error_type`, `error_message`, `failed_at`, and the source topic, partition and offset.
2. Writes the batch **in one transaction**:
   - parent stubs, so telemetry can arrive before its session;
   - bulk inserts for telemetry and race control (`ON CONFLICT DO NOTHING` on `event_id`);
   - upserts for reference rows on their natural keys (unchanged rows aren't touched);
   - `replay_progress` (processed, inserted, duplicates and placeholder counts per replay and partition).
3. Waits until any dead letters are confirmed by Kafka, then **commits offsets synchronously**. Offsets never move before the database commit.

**Delivery is at-least-once, with idempotent persistence.** Redelivery and repeated replays never create duplicate rows, and tests prove it, including a crash between the database commit and the offset commit. It isn't described as exactly-once.

**Errors:**
- **A row the database rejects** (out-of-range value, constraint): the batch is split in halves until that row is isolated. It goes to the DLQ and the rest are stored.
- **Connection problems:** the whole batch is retried up to 5 times, waiting up to 30 s between attempts. If it still fails, the process exits non-zero, so it's restarted and the batch is redelivered.
- **Any other database error:** treated as a bug. The process exits rather than sending the whole stream to the DLQ.

Every 10 s it writes a heartbeat to `consumer_status`: last poll, last commit, broker connected, totals, and lag per partition.

## `GET /health`

Runs `SELECT 1` and reports the consumer's and producer's heartbeats. A heartbeat older than 30 s means that worker is offline. The endpoint returns 200 whenever the API and database work, even if a worker is down (for example, Aiven is powered off), so Render doesn't restart-loop the service. It returns 503 only when the database is unreachable.

## Settings

See `.env.example`. The consumer needs `DATABASE_URL` and `KAFKA_BOOTSTRAP_SERVERS`. `CONSUMER_ID` names it in `consumer_status` (default: `consumer-<hostname>`).

## Tests

`python scripts/dev.py test` runs them in Docker against a real Postgres and Kafka. `-m "not integration"` runs the unit tests alone.
