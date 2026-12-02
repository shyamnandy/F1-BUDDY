# Deployment

The platform runs in two modes (spec §15, §16):

- **Local (Docker Compose):** the reference environment, used for development, CI parity and the end-to-end test. `python scripts/dev.py up` starts everything; see the root README.
- **Free cloud demo ($0, no payment card):** this guide.

| Component | Host | Notes |
|---|---|---|
| Frontend | Vercel (Hobby) | Static Vite build from `frontend/`; `frontend/vercel.json` sends every page link to `index.html` |
| API + consumer + producer worker | Render free web service, Singapore | One container, three processes (`deploy/render/Dockerfile`, `scripts/start-render.sh`) |
| Kafka | Aiven free tier | 3 topics × 2 partitions, SASL_SSL + SCRAM-SHA-256 |
| Database | Supabase free, Singapore | Session pooler (IPv4) |
| LLM | Gemini API free tier | Key from a Google AI Studio project with no billing |
| Keep-alive | cron-job.org | `GET /health` every 10 minutes |

**Never add a payment method to any of these.** Without one, every service stops or throttles at its limit instead of charging (Render suspends, Supabase restricts, Aiven throttles, Gemini returns 429).

Secrets live in two places only: Render's environment settings, and a git-ignored `.env.cloud` on your laptop for the one-off commands below. Neither file nor value is ever committed.

---

## 1. Admin secrets

```powershell
python scripts/dev.py hash-password        # asks for a password (12+ characters) twice, prints an Argon2id hash
python -c "import secrets; print(secrets.token_urlsafe(48))"   # JWT_SECRET
```

`hash-password` runs inside the backend Docker image, so Docker Desktop must be running. The password prompt shows nothing while you type or paste. Keep the password, the hash (`ADMIN_PASSWORD_HASH`) and `JWT_SECRET` in a password manager. The hash contains `$` signs: never put it inside a PowerShell double-quoted string.

## 2. Supabase

1. supabase.com → New project → region **Southeast Asia (Singapore)** → generate and save a database password → Free plan.
2. Untick **Enable Data API**. The browser never talks to Supabase; only the backend does, over Postgres.
3. **Connect → Direct → Connection method: Session pooler → Type: URI.** Copy it, put the password in place of `[YOUR-DATABASE-PASSWORD]` (no brackets) and add `?sslmode=require`:

   ```
   postgresql://postgres.<project-ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require
   ```

   - Not **Direct connection**: it is IPv6-only and Render has no outbound IPv6.
   - Not **Transaction pooler** (port 6543): it breaks psycopg's prepared statements.
   - If the password contains `@ : / ? # %`, reset it to letters and digits only (or percent-encode it).

## 3. Aiven Kafka

1. aiven.io → sign up (no card) → Create service → **Apache Kafka** → **Free** plan → the free region group nearest Singapore. Wait for **Running**.
2. **Overview → Connection information:** if SASL isn't offered, enable `kafka_authentication_methods.sasl` under **Service settings → Advanced configuration**.
3. **Topics → Create topic** for `f1.telemetry.raw`, `f1.session.reference` and `f1.dlq`, each with **2 partitions** and retention **259200000 ms** (3 days). Details: `infrastructure/kafka/topics.md`.
4. From **Connection information (SASL)** note the host:port, the user (`avnadmin`) and its password, and download the **CA certificate** to a folder outside the repository (for example `C:\Users\<you>\f1-secrets\aiven-ca.pem`).

The free tier has a single default user, so the producer and consumer share `avnadmin` (spec §6.6 allows this when separate users aren't available).

## 4. `.env.cloud` (laptop only)

Create `.env.cloud` in the repository root. It is git-ignored (`.env.*` in `.gitignore`).

```
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require
KAFKA_BOOTSTRAP_SERVERS=<service>.aivencloud.com:<port>
KAFKA_SASL_USERNAME=avnadmin
KAFKA_SASL_PASSWORD=<password>
KAFKA_SSL_CA_FILE=C:\Users\<you>\f1-secrets\aiven-ca.pem
```

`KAFKA_SECURITY_PROTOCOL` and `KAFKA_SASL_MECHANISM` default to `SASL_SSL` and `SCRAM-SHA-256`. The Gemini key for `ai-examples` still comes from `.env`.

Then create the tables on Supabase:

```powershell
python scripts/dev.py migrate --cloud
```

### The `--cloud` commands

`migrate`, `corners`, `anomalies`, `ai-examples` and `backfill` accept `--cloud`. They run in the same Docker images as locally, but read `.env.cloud`. Values reach the container through the environment (`docker compose run -e NAME`), so they never appear on a command line, in the printed command or in shell history. The CA certificate file is read on the host and passed as `KAFKA_SSL_CA_PEM`.

| Command | Needs |
|---|---|
| `python scripts/dev.py migrate --cloud` | `DATABASE_URL` |
| `python scripts/dev.py corners --session 11377 --cloud` | `DATABASE_URL`, internet |
| `python scripts/dev.py anomalies --session 11377 --cloud` | `DATABASE_URL` |
| `python scripts/dev.py ai-examples --session 11377 --persona fan --cloud` | `DATABASE_URL`, `GEMINI_API_KEY` in `.env` (uses quota) |
| `python scripts/dev.py backfill --session 11377 --cloud` | `DATABASE_URL` + all Aiven settings |

## 5. Render

1. render.com → sign in with GitHub → **New → Web Service** → this repository.
2. **Language:** Docker. **Dockerfile path:** `deploy/render/Dockerfile`. **Docker build context:** `.` (repository root). **Region:** Singapore. **Instance type:** Free. **Health check path:** `/health`.
3. Environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | as in `.env.cloud` |
| `KAFKA_BOOTSTRAP_SERVERS` | as in `.env.cloud` |
| `KAFKA_SECURITY_PROTOCOL` | `SASL_SSL` |
| `KAFKA_SASL_MECHANISM` | `SCRAM-SHA-256` |
| `KAFKA_SASL_USERNAME` | `avnadmin` |
| `KAFKA_SASL_PASSWORD` | as in `.env.cloud` |
| `KAFKA_SSL_CA_PEM` | the whole CA file, including the `BEGIN` and `END` lines |
| `ADMIN_PASSWORD_HASH` | the `$argon2id$…` line, without quotes |
| `JWT_SECRET` | from step 1 |
| `GEMINI_API_KEY` | from Google AI Studio (a project with no billing) |
| `GEMINI_BASE_URL` | `https://<project>.vercel.app/api/gemini/` (the Gemini relay; see below) |
| `GEMINI_RELAY_SECRET` | a long random string, the same as on Vercel |
| `PRODUCER_ID` | `producer-render` |
| `CONSUMER_ID` | `consumer-render` |
| `CLIENT_IP_HEADER` | `True-Client-IP` |
| `CORS_ORIGINS` | `http://localhost:5173` until the Vercel URL exists, then that URL |

4. Create the service, wait for the build, and open `https://<service>.onrender.com/health`. It should report `"status":"ok"`.

**Why `CLIENT_IP_HEADER`:** every request reaches the container from Render's proxy, so the socket address is the same for all visitors and the per-IP limits (5 sign-in attempts a minute, `AI_PER_IP_HOURLY_CAP` AI questions an hour) would apply to everyone at once. Render appends to an incoming `X-Forwarded-For` instead of replacing it, so its first entry can be forged and isn't trusted. `True-Client-IP` is set by the Cloudflare edge in front of Render. When the header is missing, the API falls back to the socket address (`backend/app/utils/client_ip.py`).

**If the CA certificate loses its line breaks** (the consumer logs an SSL error such as `ssl.ca.pem failed` or `certificate verify failed`), paste it again in Render's multi-line editor so it keeps its line breaks. If that still fails, use a Render secret file instead.

## 6. Vercel

1. vercel.com → sign in with GitHub (Hobby) → **Add New → Project** → this repository → **Root directory:** `frontend`. Vite is detected automatically.
2. Environment variable `VITE_API_BASE_URL=https://<service>.onrender.com` (no trailing slash). It is read at build time, so a change needs a redeploy.
3. Deploy and note the `https://<project>.vercel.app` URL.

## 7. Connect them

On Render, set `CORS_ORIGINS=https://<project>.vercel.app` (comma-separated if there are several origins) and save. Render redeploys.

## 7a. Gemini relay (Render can't call Gemini directly)

Google geolocates the address that calls the Gemini API, and it refuses most calls from Render's Singapore servers with **"User location is not supported for the API use"**, although Singapore is a supported country (Render's outbound addresses are mislabelled). So the backend sends its Gemini requests to a small Vercel Function, `frontend/api/gemini.ts`, pinned to Vercel's US region (`iad1` in `frontend/vercel.json`), which forwards them unchanged to Google. Everything else stays on Render, next to the database. It costs about 0.3 s per model call. The relay needs a shared secret header and only reaches `generativelanguage.googleapis.com`, so it isn't an open proxy. Locally, leave both settings empty: calls go straight to Google.

1. Make a secret: `python -c "import secrets; print(secrets.token_urlsafe(32))"`.
2. Vercel → the project → **Settings → Environment Variables** → `GEMINI_RELAY_SECRET` = the secret (Production). Vercel reads it at the next deploy.
3. Check the relay once deployed (no API key needed). Without the secret it must answer 403; with it, Google answers (an error about the missing API key proves the request reached Google from the US):
   ```
   curl -s -X POST https://<project>.vercel.app/api/gemini/v1/interactions
   curl -s -X POST https://<project>.vercel.app/api/gemini/v1/interactions -H "x-relay-secret: <secret>"
   ```
4. Render → **Environment** → add `GEMINI_BASE_URL=https://<project>.vercel.app/api/gemini/` and `GEMINI_RELAY_SECRET=<secret>`. Render redeploys.

## 8. Keep-alive

On cron-job.org, create a job that calls `GET https://<service>.onrender.com/health` every 10 minutes. It keeps Render awake (it sleeps after 15 minutes without traffic), and the health check's `SELECT 1` keeps Supabase from pausing. Don't use GitHub Actions schedules (they run late and are disabled after 60 days without commits) or Render cron jobs (paid). Never loop replays to keep Aiven awake.

## 9. Load a race

Backfill from the laptop: the local producer publishes to Aiven, and Render's consumer writes to Supabase. This keeps the producer's CPU and bandwidth off Render's 0.1 CPU and 5 GB/month.

```powershell
python scripts/dev.py backfill --session 11377 --cloud
python scripts/dev.py corners --session 11377 --cloud
python scripts/dev.py anomalies --session 11377 --cloud
python scripts/dev.py ai-examples --session 11377 --persona fan --cloud
python scripts/dev.py ai-examples --session 11377 --persona engineer --cloud
```

Deploying the AI assistant slice, in this order:

1. **Migrate before pushing.** Run `python scripts/dev.py migrate --cloud`. Migration 0009 adds the nullable `ai_query_log.trace` column; it is additive and safe for the old code. Without it, the new code returns 500 on every AI query and on `/api/ai/examples`, because it reads and writes `trace`. Nothing on Render runs migrations.
2. **Push** and wait for the Render deploy. (Vercel may finish first; until Render does, the new frontend gets a 404 on `/api/ai/query/stream`.)
3. **Regenerate the cloud examples for both personas**, so the saved answers carry traces:
   ```
   python scripts/dev.py ai-examples --session 11377 --persona fan --cloud
   python scripts/dev.py ai-examples --session 11377 --persona engineer --cloud
   ```
   Until this finishes, the saved v3 answers are hidden (`ANSWER_VERSION` is 4): examples show no "Saved answer" badge and clicking one calls the model live.
4. **Smoke test the stream** (uses a little model quota):
   ```
   curl -N -X POST https://f1-buddy.onrender.com/api/ai/query/stream -H "Content-Type: application/json" -H "Origin: https://f1-buddy.vercel.app" -d "{\"session_key\":11377,\"question\":\"Who won the race?\"}"
   ```
   Expect a few `event: step` frames arriving spaced out over time, then one `event: answer` frame with the answer JSON, and an `access-control-allow-origin: https://f1-buddy.vercel.app` header (add `-i` to see headers). If everything arrives at once at the end, something is buffering the stream.

The backfill uses its own producer ID (`producer-backfill`), so a restart of the Render worker never marks it INTERRUPTED. Check progress at `https://<service>.onrender.com/api/replay/status`. Replays started from the dashboard run on Render's producer worker instead. That works for driver subsets; for a full grid, prefer the laptop.

---

## Aiven power-off runbook (spec §6.7)

Aiven powers a free service off after 24 hours with nothing produced or consumed, and **topic data is lost** (the configuration is kept). Data already in Supabase is unaffected, so the dashboard and the AI keep working.

Before a demo or a new backfill:

1. Power the service on in the Aiven console and wait for **Running**.
2. Check that the three topics exist; re-create any that are missing (step 3 above).
3. Open `/health` and check that the consumer has reconnected. Render restarts the container if the consumer exits.

## Free-tier limits (spec §2, checked 2026-11-29)

| Service | Limit | What happens at the limit |
|---|---|---|
| Render | 0.1 CPU, 512 MB; 750 instance hours/month (one always-on service ≈ 744); 5 GB outbound/month; sleeps after 15 min idle, ~1 min to wake | Suspends. Only one free service: don't create a second |
| Supabase | 500 MB database; 5 GB egress/month; pauses after ~7 days of low activity | Restricted (read-only at 95 % disk) |
| Aiven | ~250 KiB/s; 5 topics × 2 partitions; 3-day retention; powers off after 24 h idle | Throttles; data lost on power-off |
| Gemini | Flash-class ~20 requests/day per model, Flash-Lite ~500/day; resets at midnight Pacific | 429; the app falls back to Flash-Lite, then to cached answers |
| OpenF1 | 3 requests/s, 30/min; no live data without a sponsor tier | Producer pauses and retries |

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Browser console shows a CORS error | `CORS_ORIGINS` on Render doesn't exactly match the Vercel URL (scheme, no trailing slash) |
| Refreshing a dashboard page on Vercel gives 404 | `frontend/vercel.json` missing, or the root directory isn't `frontend` |
| Frontend calls `localhost:8000` | `VITE_API_BASE_URL` was set after the build; redeploy on Vercel |
| `/health` slow on first open | Render was asleep; the keep-alive job isn't running |
| Consumer can't connect to Kafka | Aiven powered off, SASL not enabled, wrong port (use the SASL port), or a damaged CA certificate |
| `migrate --cloud` can't connect | Direct-connection or transaction-pooler URL instead of the session pooler, or a password with special characters |
| Admin sign-in answers 503 | `ADMIN_PASSWORD_HASH` or `JWT_SECRET` not set on Render |
