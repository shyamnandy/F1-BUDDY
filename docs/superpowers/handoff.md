# Handoff: Phase 8 after the remaining-pages slice

Updated: 2026-12-02 (Wed night). Written so a fresh Claude Code chat can continue without the earlier conversation.
Memory (`MEMORY.md`) holds the owner's standing rules; this file holds where the work stands.

## Hard rules (owner)
- **Never commit or push.** The owner commits everything. Leave changes in the working tree.
- **$0 hosting, no payment card anywhere.** Gemini free tier only. The key stays in `.env`: never exported, never printed.
- **Deadline: Thursday 3 Dec 2026, night.** The whole UI now exists (Wednesday night). Thursday is for the owner's feedback and fixes.
- **The AI assistant is the selling point.** The owner is interviewing at Motorq. The design takes inspiration from FuseAI but copies nothing. When scope must shrink, cut other pages before assistant work.
- **Rhythm:** finish one slice, then STOP and give a clear "SLICE X DONE" signal, with what to commit and a kickoff prompt for a new chat. Update this file at the end of every slice.
- **Own design:** the UI was built my own way first. The owner now gives changes.
- Run `graphify update .` once at the end of each slice, not per task.

## Production (live since 2026-12-01)
- **Services:**
  - frontend: https://f1-buddy.vercel.app;
  - API: https://f1-buddy.onrender.com (API, consumer and producer in one Render free container);
  - Supabase Postgres, Aiven Kafka, a cron-job.org keep-alive, and the Gemini relay on Vercel (`frontend/api/gemini.ts`, see `docs/deployment.md` §7a).
- Guide: `docs/deployment.md`. Race 11377 (2026 Azerbaijan GP) is fully loaded.
- Vercel and Render redeploy on every push to main.
- **The AI slice is deployed and verified** (2026-12-02): the relay works, a verified answer came back, and the AI context is cached per session (6.4 s → ms on Render).
- Checked 2026-12-02 19:30: production `/health` is ok, the producer is heartbeating (idle), and a COMPLETED detection run exists for 11377.

### Deploying this slice (remaining pages)
1. **No migration and no new environment variables.** The owner commits and pushes; Render and Vercel redeploy.
2. **Admin sign-in** needs `ADMIN_PASSWORD_HASH` and `JWT_SECRET` on Render (`docs/deployment.md` step 1 and the env table). If `/admin` answers "not configured" (503), set them.
3. **Smoke test on Vercel:**
   - Overview as Race Engineer: Data at a glance, Race pace, Strongest anomalies, Data trust.
   - Driver and Compare: pick cars in the header.
   - Anomalies list and a detail page.
   - Replay.
   - Admin: sign in and run detection once. Optionally start a short backfill replay of a few drivers and stop it.
   The first `/pace` call after a deploy takes several seconds (it classifies every lap); later calls come from the per-process cache.
4. Never press Ask buttons in automated checks (Gemini quota). Asking a question by hand is fine.

## Done
- **Earlier work:**
  - Phases 0–7 (pipeline, analytics, anomalies, AI assistant backend);
  - Phase 8 slice 1 (the frame) and slice 2A (Fan Overview);
  - the AI assistant slice (Behind this answer, live SSE steps, follow-ups, full-page assistant, Ask about this, circuit and sector tools).
  - Plans: `docs/superpowers/plans/`. Ledgers, reviews and fix reports: `.superpowers/sdd/<plan>/` (git-ignored, local only).
- **Remaining-pages slice.** Plan: `docs/superpowers/plans/2026-12-02-phase8-remaining-pages.md`. Ledger, task reviews, final review and fix reports: `.superpowers/sdd/2026-12-02-phase8-remaining-pages/`.
  - **Header nav row:** Overview · Driver · Compare · Anomalies · Replay · Assistant · Admin. The links keep the query string (`components/layout/nav.ts`), and the row wraps on phones.
  - **Engineer Overview:**
    - engineer takeaways;
    - "Data at a glance" (clean laps, race periods, anomalies by severity, telemetry samples);
    - "Race pace" table (best and median clean lap, rank in field, gap to the quickest median, MAD consistency, clean laps, laps left out by reason, sortable);
    - running order and speed trace;
    - strongest anomalies (linking to their detail);
    - "Data trust" (pipeline health, rows persisted, failed messages, last detection, provenance).
  - **Driver page** (`/driver`, car = the header's first chosen driver):
    - summary (result, pace rank, best lap, stints);
    - lap-time chart (clean vs left-out laps, Safety Car shading; click a point to move the lap);
    - laps table with sector times and exclusion reasons;
    - stints with degradation per lap;
    - one-lap analysis (speed, throttle, brake and gear over distance, braking zones table, speed traps). The analysed lap is the dashboard's lap (the slider).
  - **Driver Comparison** (`/compare`, the header's two drivers):
    - modes: fastest clean, same lap, median clean;
    - laps compared with named deltas and a plain-words summary;
    - delta over the lap;
    - overlaid speed, throttle and brake;
    - where the time went;
    - corner by corner.
  - **Anomalies:**
    - a list (`/anomalies`) with URL filters (driver, lap, type, severity, order), pagination and run-status lines;
    - a detail page (`/anomalies/:id`) with observed against baseline, context, the speed segment against the baseline, and a link to the lap on the Driver page;
    - takeaway evidence for an anomaly now opens its detail.
  - **Replay / Telemetry** (`/replay`):
    - replay status (producer, run, checkpoint, persisted rows with duplicates, consumer lag, failed messages);
    - telemetry small multiples (speed, RPM, throttle, brake, gear). While a replay runs, they follow the replay clock (`until`).
  - **Admin** (`/admin`):
    - sign-in (token in memory and sessionStorage `f1.admin`, never localStorage; a 401 signs out with a notice);
    - replay control (start with session, mode, speed and drivers; pause, resume, stop) with a polled command log;
    - anomaly-detection button;
    - the replay status card.
  - **"Ask about this"** on every data card: 18 new card ids, plus `drivers`/`laps` overrides so Driver, Compare and anomaly asks carry the right cars and laps.
  - **Backend:**
    - `GET /api/sessions/{key}/pace` (pace table plus per-stint degradation), cached per process by `services/session_cache.py`. The cache is shared with the AI context: row-count fingerprint plus a 10-minute TTL.
    - `POST /api/admin/producer/commands` and `GET /api/admin/producer/commands/{id}` (through `producer_commands`; 503 `producer_offline` without a heartbeat in the last 30 s; 422 on bad args).
  - **Shared frontend pieces:** `StackedChart` (synced multi-panel chart with thinned turn labels and a table view), `labels.ts`, `direction.ts` (named directions), `DriverPicker`, `KpiTile`, `SeverityBadge`, `Cell`, and the `--field-line` token for form borders.
- **Verified 2026-12-02 (night):**
  - backend 584 and producer 91 tests pass; frontend 43 files and 321 tests pass, and lint, typecheck and build are clean;
  - the browser check on the local stack is green on every new page (0 console errors, 0 failed requests). Screenshots: `docs/screenshots/phase8-s3-{engineer,driver,driver-light,compare,compare-phone,anomalies,anomaly-detail,replay,admin}.png`;
  - `/pace` locally: 2.6 s cold, 0.23 s cached;
  - the final review (Opus) found 0 Critical and 6 Important issues, all fixed and re-reviewed: the pace cache, stretched empty cards, turn-label collisions, phone layout, copy, and field-border contrast.

## Next: the owner's feedback (Thursday)
The whole UI exists. Collect the owner's changes and fix them. Keep the assistant first if time runs short.

**Deferred minors** (triaged "can wait" in `.superpowers/sdd/2026-12-02-phase8-remaining-pages/final-review-report.md`):
- **Error and loading states:**
  - replay control waits forever when the replay status fails (M3);
  - Compare shows endless skeletons when the roster request fails (M4);
  - eight new cards offer "Try again" on API errors (M5);
  - KpiCard is all-or-nothing (M8).
- **Dead code:** unused `useAllLaps` and the `PipelineStatus` card export (M6).
- **Tests:** slow real-timer tests (M7); `TakeawaysCard.test.tsx` flakes now and then under full-suite load and passes alone.
- **Smaller behaviour:**
  - anomaly filter edge cases: a stale `adriver`, and a refetch per lap keystroke (M9);
  - pace rank tie-break (M10);
  - the session-cache fingerprint ignores stint and telemetry rows (the 10-minute TTL covers them).
- **Carried from earlier slices:**
  - the AI history block isn't delimited;
  - the draft isn't shared between the panel and the full page;
  - `formatArguments` doesn't handle nested values;
  - cache finished-session Overview responses;
  - story copy for other races;
  - the benchmark limitation wording (top speed comes from all laps).

**Deferred until after feedback:**
- the track strip;
- zone-by-zone teammate gaps;
- purge and run history in Admin;
- a deep accessibility and tablet pass;
- persona-specific wording on the non-Overview pages (today only the Overview differs by persona);
- the primary-model golden eval (when Gemini isn't overloaded).

**Phase 9 items:** Render peak memory (the owner checks the Metrics tab now that /pace and the AI context are cached in-process); the cold `/pace` time on Render.

**Offered, not yet asked:** an end-to-end interview explainer covering the pipeline and the bot's internals, with diagrams and real numbers. Ask the owner when the interview is; if it's soon, write it first.

## How to run things
- **Local stack:** `python scripts/dev.py up` (it applies migrations, rebuilds the API image, and is needed after backend changes).
- **Backend tests:** `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths>`. Full run: `python scripts/dev.py test`. Docker Desktop has stopped mid-session before; restart it if `docker info` fails.
- **Frontend** (use the upper-case path!): `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build`.
- **Browser check:** `scripts/browser_check.py`.
  - CORS allows only `localhost:5173`. Start Vite with `VITE_API_BASE_URL=http://localhost:8000`, then run with `BASE_URL=http://localhost:5173` and `CHROMIUM_ARGS='--host-resolver-rules="MAP localhost host.docker.internal"'`. See `.superpowers/sdd/2026-12-02-phase8-remaining-pages/task-11-report.md`.
  - Never type free questions or press Ask buttons in the browser check (Gemini quota). Never type the admin password there.
- **AI:**
  - `python scripts/dev.py ai-eval --model <m> --questions 14,21-25`;
  - `python scripts/dev.py ai-examples --session 11377 --persona fan|engineer [--cloud]`. These use quota, and the key comes from `.env`.
- **Anomaly detection locally:** `python scripts/dev.py anomalies --session 11377` (no Gemini).
- **Review-diff snapshots without committing:** `.superpowers/sdd/<plan>/snap.sh` (a temp index plus `git commit-tree`), and `pkg.sh` for path-limited review diffs. Only snapshot when no implementer is mid-build, or path-limit the diff.
