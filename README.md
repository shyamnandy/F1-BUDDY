# 🏎️ F1 Telemetry Intelligence Platform

> **Watch a Formula 1 race stream in, lap by lap, and ask an AI race engineer what's happening.** A real race is replayed from OpenF1 through Kafka into Postgres, charted live, scanned for unusual telemetry, and explained by an assistant that can only quote numbers it got from the data.

🔗 [**Live demo**](https://f1-buddy.vercel.app) · [Engineering challenges](docs/CHALLENGES.md) · [Deployment guide](docs/deployment.md) · [Eval results](evals/README.md)

![Stack](https://img.shields.io/badge/stack-FastAPI%20·%20Kafka%20·%20Postgres%20·%20React-e8590c) ![Cost](https://img.shields.io/badge/hosting-%240%2C%20no%20card-2f9e44) ![Race](https://img.shields.io/badge/race-2026%20Azerbaijan%20GP-1c7ed6) ![Data](https://img.shields.io/badge/data-OpenF1-495057) ![License](https://img.shields.io/badge/license-MIT-868e96)

---

## ✨ Features

- 📡 **Live replay**: a real race streams through Kafka at real speed (or faster), and the dashboard follows it lap by lap
- ⏱️ **Live mode**: every card, chart and AI answer sees the race only **up to the current lap**, with no spoilers from later
- 🤖 **AI race engineer**: ask in plain English. It calls **15 analysis tools**, and every number in its answer is checked against them before you see it
- 🎭 **Two personas**: 🧑‍🤝‍🧑 *Fan* (short, story-first) or 🔧 *Race Engineer* (deltas, braking zones, caveats), one switch for the whole app
- 🔍 **Behind this answer**: see each answer's pipeline: context, tools chosen, tools run, numbers checked, cached
- 🚨 **Anomaly detection**: robust statistics flag unusual laps, speed deficits, braking shifts, RPM and throttle patterns (**189 findings** on the Baku race, nine checked by hand)
- ⚔️ **Driver comparison**: two laps aligned by distance, with the delta, where the time went, and corner-by-corner braking
- 🏁 **Fan overview**: takeaways, race story, positions and gap charts, tyre strategy, teammate battles, sector heat map
- 🧪 **Golden eval**: a 225-question benchmark scored by code, with no AI judge ([results](evals/README.md))
- 💸 **$0 to run**: every service is on a free tier, with no payment card anywhere

---

## 🔬 How it works

```
  🌐 OpenF1 API (historical race)
        ↓  producer: fetches 5-minute windows, per driver, merged by time
  📨 Kafka   f1.telemetry.raw  ·  f1.session.reference  ·  f1.dlq
        ↓  consumer: validates every event, writes a batch in one transaction, then commits offsets
  🐘 Postgres  (laps, stints, telemetry, race control, results…)
        ↓
  📐 Analytics + 🚨 anomaly detection   (deterministic Python / numpy: the numbers come from here)
        ↓
  ⚡ FastAPI   ──→   🤖 AI assistant   (Gemini + 15 tools + number grounding)
        ↓
  🖥️ React dashboard   (follows the replay clock, Live or Full race)
```

**Delivery is at-least-once with idempotent writes.** Event IDs are deterministic, so a redelivered message or a repeated replay never creates a duplicate row, and the tests prove it, including a crash between the database commit and the offset commit.

```mermaid
flowchart LR
    O[(OpenF1)] -->|HTTP| P[Producer]
    P -->|events| K{{Kafka<br/>Aiven}}
    K --> C[Consumer]
    C -->|bad events| D[[f1.dlq]]
    C --> DB[(Postgres<br/>Supabase)]
    DB --> API[FastAPI]
    API <--> AI[AI assistant<br/>15 tools]
    AI <-->|via US relay| G[Gemini]
    API --> FE[React dashboard<br/>Vercel]
    FE -.->|start / pause replay| API
    API -.->|producer_commands| P
```

### 🤖 How an AI answer is made

```
  ❓ Question + persona + page + lap + chosen drivers
        ↓
  🧠 Gemini picks tools  (get_running_order, compare_drivers, analyze_braking, lookup_knowledge…)
        ↓  run in parallel, each result < ~2k tokens, with evidence + limitations
  ✍️ Gemini writes the answer  (at most 4 model calls per question)
        ↓
  🔢 Grounding: every number must match a tool value  →  unverified? regenerate once
        ↓
  💾 Cached 7 days (verified answers only)  ·  📝 logged with its full trace
```

The model never computes or invents a number. Tools **name the winner** (`lap_gap: {faster: RUS, by_s: 0.365}`) instead of returning signed gaps, because a model once read a sign backwards.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript, Vite, Tailwind CSS 4 |
| Charts / data fetching | Recharts · TanStack Query · React Router |
| Backend API | FastAPI (Python 3.12), Pydantic v2 |
| Streaming | Apache Kafka (`confluent-kafka`), KRaft locally, Aiven in the cloud |
| Database | PostgreSQL 17 via psycopg 3 (plain SQL, no ORM) |
| Analytics | numpy, deterministic, with no LLM involved |
| AI / LLM | Google Gemini (`google-genai`, Interactions API), Flash primary and Flash-Lite fallback |
| Auth | Argon2id password hash + HS256 JWT (one admin) |
| Testing | pytest against real Postgres + Kafka · Vitest + Testing Library · Playwright browser check |
| CI | GitHub Actions: producer, backend and frontend, with no external calls |

---

## 🚀 Quick Start

### Prerequisites

- 🐳 **Docker Desktop**: the Python services and their tests run inside Docker
- 🐍 **Python 3.11+**: only for the `scripts/dev.py` task runner (standard library only)
- 🟢 **Node.js 20+**: only for the frontend dev server

### 1. Backend, Kafka and Postgres

```bash
python scripts/dev.py up          # Kafka (+ topics), Postgres, migrations, producer, consumer, API
                                  # → http://localhost:8000/health
```

### 2. Load a race

```bash
python scripts/dev.py backfill --session 11377            # the whole 2026 Azerbaijan GP, in the foreground
python scripts/dev.py corners --session 11377             # turn numbers for the circuit
python scripts/dev.py anomalies --session 11377           # run anomaly detection
```

Or stream it at real speed through the worker:

```bash
python scripts/dev.py command start '{"session_key": 11377, "mode": "paced", "drivers": [3, 63]}'
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                       # → http://localhost:5173
```

### 4. Tests

```bash
python scripts/dev.py test        # producer + backend, inside Docker, against real Postgres and Kafka
cd frontend && npm test           # Vitest
```

```bash
python scripts/dev.py down        # stop everything (add --volumes to delete the local database)
```

---

## 🔑 Environment variables

Everything has a local default, so `.env` is optional. Copy [`.env.example`](.env.example) only to change something.

| Key | Purpose | Get it from |
|---|---|---|
| `GEMINI_API_KEY` | The AI assistant. Without it, only cached answers are served | [aistudio.google.com](https://aistudio.google.com) (free, **project with no billing**) |
| `GEMINI_EVAL_API_KEY` | Optional: a second key so eval runs never spend the app's quota | Another AI Studio project |
| `ADMIN_PASSWORD_HASH` | Admin sign-in (start/stop replays, run detection) | `python scripts/dev.py hash-password` |
| `JWT_SECRET` | Signs admin tokens (≥ 32 characters) | `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `CORS_ORIGINS` | Which frontends may call the API | e.g. `http://localhost:5173` |
| `VITE_API_BASE_URL` | Where the frontend finds the API (build time) | default `http://localhost:8000` |
| `POSTGRES_*`, `KAFKA_*` | Local ports, credentials and topic names | defaults in `docker-compose.yml` |

Cloud settings (`DATABASE_URL`, Kafka SASL, Gemini relay) are in the [deployment guide](docs/deployment.md).

---

## 📁 Project Structure

Every folder has its own README. Click through for the details.

```
F1-BUDDY/
├── 📡 producer/           # OpenF1 → Kafka replay engine                        → README
├── ⚙️ backend/            # FastAPI, Kafka consumer, analytics, anomalies, AI   → README
│   ├── app/
│   │   ├── ai/            #   assistant: agent loop, 15 tools, grounding, knowledge notes
│   │   ├── analytics/     #   laps, comparison, race state, story, sectors (numpy)
│   │   ├── anomaly_detection/
│   │   ├── kafka/         #   consumer worker, DLQ, heartbeat
│   │   └── controllers/   #   API routes
│   └── migrations/        #   plain SQL, 0001 → 0009
├── 🖥️ frontend/           # React dashboard + Gemini relay (Vercel Function)    → README
├── 📜 contracts/          # sample Kafka events both apps are tested against    → README
├── 🧾 fixtures/           # real, trimmed OpenF1 responses for tests            → README
├── 🧪 evals/              # 225-question golden dataset + results               → README
├── 🧱 infrastructure/     # Kafka topics and broker/client settings             → README
├── 🚢 deploy/             # the combined Render image                           → README
├── 🛠️ scripts/            # dev.py task runner, fixture recorder, browser check → README
├── 📚 docs/               # spec, verification notes, challenges, deployment
└── 🐳 docker-compose.yml  # the local reference environment
```

| Folder | README |
|---|---|
| `producer/` | [producer/README.md](producer/README.md) |
| `backend/` | [backend/README.md](backend/README.md) |
| `frontend/` | [frontend/README.md](frontend/README.md) |
| `contracts/` | [contracts/README.md](contracts/README.md) |
| `fixtures/` | [fixtures/README.md](fixtures/README.md) |
| `evals/` | [evals/README.md](evals/README.md) |
| `infrastructure/` | [infrastructure/README.md](infrastructure/README.md) |
| `deploy/` | [deploy/README.md](deploy/README.md) |
| `scripts/` | [scripts/README.md](scripts/README.md) |

---

## 🌐 Deployment

| Component | Host | Free-tier catch |
|---|---|---|
| 🖥️ Frontend + Gemini relay | **Vercel** Hobby | Relay pinned to a US region, because Google refuses Render's Singapore IPs |
| ⚙️ API + consumer + producer | **Render** free web service | One container, **three processes** (background workers aren't free) |
| 📨 Kafka | **Aiven** free | 3 topics × 2 partitions, 3-day retention; powers off after 24 h idle |
| 🐘 Postgres | **Supabase** free | Session pooler (the direct connection is IPv6-only) |
| 🤖 LLM | **Gemini API** free tier | ~20 requests/day on Flash, so we fall back to Flash-Lite automatically |
| ⏰ Keep-alive | **cron-job.org** | `GET /health` every 10 min keeps Render awake and Supabase unpaused |

**💰 Infra cost: $0, with no payment card on any service.** Without one, every service stops at its limit instead of billing. Step by step: [docs/deployment.md](docs/deployment.md).

---

## 🧠 Engineering notes

Problems worth reading about:

- 🏁 **The requested race didn't exist.** OpenF1 marks the 2026 Bahrain weekend as cancelled, so we switched to Baku
- 🚫 **OpenF1 locks out free users during any live session**, past races included. The replay pauses with the reason and resumes later
- 🛞 **Lap 36 isn't a pit stop.** The whole field was sent down the pit lane under the Safety Car
- 🔩 **155 "RPM anomalies" were really braking.** OpenF1's gear reading lags downshifts by ~2 s
- 🔄 **Every number right, direction wrong.** Why the tools now name the faster driver
- 🌏 **Google refuses Render's Singapore IPs.** Hence a small, locked-down relay on Vercel

📖 [CHALLENGES.md](docs/CHALLENGES.md) · 🔍 [verification-notes.md](docs/verification-notes.md) (every threshold checked against real data) · 📐 [the original spec](docs/F1_Telemetry_Intelligence_Master_Prompt_v2.md)

---

## 📊 Data source

Data comes from [**OpenF1**](https://openf1.org), an unofficial, community-run API for non-commercial use (CC BY-NC-SA 4.0). It isn't associated with Formula 1. Replayed races are **historical data, never live**.

---

## 📄 License

| What | License |
|---|---|
| 💻 **Code** (everything written for this project) | [MIT](LICENSE) |
| 🏎️ **OpenF1 data** in [`fixtures/`](fixtures/README.md) and [`contracts/events/`](contracts/README.md) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), © OpenF1: non-commercial use, with credit, shared alike |

Formula 1, F1 and related marks belong to Formula One Licensing B.V. This project isn't affiliated with or endorsed by them.

🔐 Found a security issue? See [SECURITY.md](SECURITY.md).
