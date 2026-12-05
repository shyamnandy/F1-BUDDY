# F1 Telemetry Intelligence Platform

Replays a historical Formula 1 race from OpenF1 through Kafka into Postgres, then charts it, flags unusual telemetry patterns, and answers questions with an AI race-engineer assistant that is grounded in the data. It runs entirely on free tiers, with no payment card.

> **Status:** under construction. Phases 0–3 are done (sources verified; repo, local Kafka and Postgres, schema, event contracts, CI; the producer; the consumer, `/health` and the combined Render image). Phase 4 (read API and a first dashboard page) is built. The full README arrives with Phase 10.

The design is in [F1_Telemetry_Intelligence_Master_Prompt_v2.md](docs/F1_Telemetry_Intelligence_Master_Prompt_v2.md), and what was verified against real data is in [docs/verification-notes.md](docs/verification-notes.md).

## The AI assistant

- **Streaming:** `POST /api/ai/query/stream` answers as server-sent events: `step` (live progress: context, model, tools, grounding), then `answer` (the same object as `POST /api/ai/query`), or `error` if something fails after the stream has begun. A saved example answer is shown without calling the model.
- **Behind this answer:** every answer carries a `trace` (`timeline` of timed steps, `context`, `follow_ups`, `card`, `run_ms`), stored in `ai_query_log.trace` (migration 0009) and shown as a six-stage pipeline.
- **Follow-ups** send up to the last two answers as context; **Ask about this** on each dashboard card asks about that card; **/assistant** is the full page with an inspector and the list of 15 tools it can use.
- Screenshots: [docked trace](docs/screenshots/phase8-ai-trace.png), [full page](docs/screenshots/phase8-ai-fullpage.png), [dark](docs/screenshots/phase8-ai-fullpage-dark.png), [phone](docs/screenshots/phase8-ai-mobile.png).

## Local development

You need **Docker Desktop** and **Python 3.11+**. The Python services and their tests run inside Docker, so nothing else needs installing.

```
python scripts/dev.py up          # Kafka (+ topics), Postgres, migrations, producer, consumer, API (localhost:8000/health)
python scripts/dev.py test        # producer and backend tests (inside Docker)
python scripts/dev.py command start '{"session_key": 11377, "mode": "backfill", "drivers": [3, 63]}'
python scripts/dev.py backfill --session 11377   # one replay in the foreground
python scripts/dev.py down        # stop (add --volumes to delete the local database)
```

Until the admin controls exist (Phase 8), `dev.py command` is how you start, pause, resume or stop a replay. The dashboard runs with `npm run dev` in `frontend/` ([README](frontend/README.md)). See [producer/README.md](producer/README.md).

The local Postgres and Kafka listen on `127.0.0.1` only and use development-only defaults (see `.env.example`).

## Layout

| Path | What |
|---|---|
| `producer/` | Fetches OpenF1 and publishes events to Kafka |
| `backend/` | FastAPI, Kafka consumer, analytics, AI assistant, and SQL migrations ([README](backend/README.md)) |
| `deploy/render/` | Combined image for Render: API, consumer and producer in one container |
| `frontend/` | React dashboard ([README](frontend/README.md)) |
| `contracts/events/` | Sample events that both apps are tested against |
| `fixtures/openf1/` | Trimmed real OpenF1 responses for tests |
| `infrastructure/kafka/` | Topic and broker notes |
| `scripts/` | `dev.py` task runner and the fixture recorder |

## Data source

Data comes from [OpenF1](https://openf1.org), an unofficial, community-run API for non-commercial use. It isn't associated with Formula 1. Replayed races are historical data, never live.
