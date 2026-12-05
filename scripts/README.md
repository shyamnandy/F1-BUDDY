# 🛠️ Scripts

> **One command for everything.** `dev.py` starts the stack, runs the tests, loads races, runs the eval and talks to production, using only Python's standard library, so it works the same on Windows, macOS and Linux. Alongside it: a fixture recorder, a browser check, and the Render start script.

---

## 📁 What's here

| Script | Runs on | Job |
|---|---|---|
| 🎮 [`dev.py`](dev.py) | your machine | The task runner: Docker Compose, tests, replays, eval, `--cloud` commands |
| 🎙️ [`record_fixtures.py`](record_fixtures.py) | your machine | Records trimmed, real OpenF1 responses into [`fixtures/`](../fixtures/README.md) |
| 🎭 [`browser_check.py`](browser_check.py) | Playwright container | Drives the real app on the real race, saves screenshots, fails on broken expectations |
| 🚀 [`start-render.sh`](start-render.sh) | Render | Starts consumer + producer + API in one container ([deploy/](../deploy/README.md)) |

---

## 🎮 `dev.py` cheat sheet

### 🏁 Stack

```bash
python scripts/dev.py up               # Kafka + topics, Postgres, migrations, producer, consumer, API; waits until healthy
python scripts/dev.py down [--volumes] # stop (--volumes deletes the local database)
python scripts/dev.py migrate          # apply SQL migrations
python scripts/dev.py test             # producer + backend tests, inside Docker
```

### 🏎️ Race data

```bash
python scripts/dev.py backfill --session 11377 [--drivers 3,63] [--from ISO] [--until ISO]
python scripts/dev.py command start '{"session_key": 11377, "mode": "paced", "drivers": [3, 63]}'
python scripts/dev.py command pause | resume | stop
python scripts/dev.py corners   --session 11377      # turn numbers for the circuit
python scripts/dev.py anomalies --session 11377      # run anomaly detection
```

### 🤖 AI

```bash
python scripts/dev.py ai-eval --model gemini-3.5-flash-lite --questions q101:q110   # golden eval → evals/
python scripts/dev.py ai-eval --list --set event                                    # preview, no model calls
python scripts/dev.py ai-examples --session 11377 [--persona fan|engineer]          # save example answers
```

### 🔧 Utilities

```bash
python scripts/dev.py hash-password    # Argon2id hash for ADMIN_PASSWORD_HASH
python scripts/dev.py fixtures         # re-record the MVP session's OpenF1 fixtures
python scripts/dev.py contracts        # regenerate contracts/events/*.json
```

### ☁️ Production: `--cloud`

Add `--cloud` to `migrate`, `corners`, `anomalies`, `ai-examples` or `backfill` to run it against **Supabase** (and, for backfill, **Aiven Kafka**) using the git-ignored `.env.cloud`.

🔒 Values from `.env.cloud` reach the container **through the environment only**. They never appear on a command line or in the output. `ai-eval` deliberately has no `--cloud`: it would spend the live app's quota.

---

## 🎙️ `record_fixtures.py`

```bash
python scripts/record_fixtures.py --session 9507 --drivers 1,4 --laps 21-25
```

- Small endpoints saved in full; `car_data` only for a few drivers over a short lap range
- Records written **unchanged**, one per line, plus a `manifest.json` (queries, row counts, fetch time)
- Stays under OpenF1's free limits (3 req/s, 30 req/min)
- ⚠️ Run it outside F1 session windows: OpenF1 locks out free users from 30 min before a session to 30 min after

---

## 🎭 `browser_check.py`

Runs inside `mcr.microsoft.com/playwright/python`, against Vite on the host and the local API. It checks the masthead text at two laps, the running order, saved example answers, the HISTORICAL REPLAY badge on phone and tablet, slider request counts, and the Fan Overview cards; it **exits 1** listing any `failed_expectations`. Screenshots go to `docs/screenshots/`. Full command: [frontend/README.md](../frontend/README.md#-checks).

---

## 🚀 `start-render.sh`

```bash
consumer &  producer worker &  uvicorn &
wait -n            # the first one to exit…
kill the others    # …takes the container down, so Render restarts it cleanly
```
