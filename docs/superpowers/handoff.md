# Handoff: Phase 8 after the AI assistant slice

Updated: 2026-12-02 (Wed). Written so a fresh Claude Code chat can continue without the earlier conversation. Memory
(`MEMORY.md`) holds the owner's standing rules; this file holds where the work stands.

## Hard rules (owner)
- **Never commit or push.** The owner commits everything. Leave changes in the working tree.
- **$0 hosting, no payment card anywhere.** Gemini free tier only. The key stays in `.env`: never exported, never printed.
- **Deadline: Thursday 3 Dec 2026, night.** The UI was due complete by Wednesday night. Thursday is for the owner's feedback and fixes.
- **The AI assistant is the selling point.** The owner is interviewing at Motorq. The design takes inspiration from FuseAI but copies nothing. When scope must shrink, cut other pages before assistant work.
- **Rhythm:** finish one slice, then STOP and give a clear "SLICE X DONE" signal, with what to commit and a kickoff prompt for a new chat. Update this file at the end of every slice.
- **Own design:** build the UI my own way first. The owner gives changes after the whole UI exists.
- Run `graphify update .` once at the end of each slice, not per task.

## Production (live since 2026-12-01)
- **Services:**
  - frontend: https://f1-buddy.vercel.app;
  - API: https://f1-buddy.onrender.com (API, consumer and producer in one Render free container);
  - Supabase Postgres, Aiven Kafka, and a cron-job.org keep-alive.
- Guide: `docs/deployment.md`. Race 11377 (2026 Azerbaijan GP) is fully loaded.
- Vercel and Render redeploy on every push to main.

### Deploying the AI slice (in this order; see `docs/deployment.md` → this slice)
1. Run `python scripts/dev.py migrate --cloud` **before pushing**. Migration 0009 adds `ai_query_log.trace`. It's additive and safe for the old code. Without it, the new code returns 500 on AI queries and examples.
2. The owner commits and pushes. Render and Vercel redeploy.
3. Run `python scripts/dev.py ai-examples --session 11377 --persona fan --cloud`, then the same with `--persona engineer`. `ANSWER_VERSION` is now "4", so the old saved answers aren't served. Reruns skip answers already saved; rerun if "model overloaded" skips some.
4. Smoke-test the stream against Render. The `curl -N` command is in `docs/deployment.md`. Expect `event: step` frames, then `event: answer`, plus an `access-control-allow-origin` header. Then ask one question in the real browser on Vercel and watch the live steps.
5. **Gemini relay (found after the first deploy on 2026-12-02).** Google refused most Gemini calls from Render's Singapore addresses with "User location is not supported". The fix is `frontend/api/gemini.ts`, a Vercel Function pinned to `iad1`. The backend sends its Gemini calls there when `GEMINI_BASE_URL` and `GEMINI_RELAY_SECRET` are set on Render, and the same secret is set on Vercel. Setup and checks: `docs/deployment.md` §7a. It was verified locally end to end: the relay forwards to Google and returned a verified answer.
6. **Two follow-up fixes from the first live run:**
   - The AI context is now cached per session in memory (`context.cached_context`). It's rebuilt when the laps, pit-stop, race-control or results row counts change, or after 10 minutes. Locally the step went from 2.4 s to 2 ms; on Render it took 6.4 s per question.
   - `get_sector_benchmark` takes the whole field in one call. A model had paged through 5 drivers at a time and run out of calls.
   - Producer tests flaked once (91/91 on rerun).
7. Open Phase 9 item: Render peak memory (the owner checks the Metrics tab). Also read the `context` step's time in "Behind this answer" on Render. Locally it's about 2.3 s per question (build_context). If it's over about 3 s on Render, add a short per-process cache of the AiContext per finished session.

## Done
- **Earlier work:**
  - Phases 0–7 (pipeline, analytics, anomalies, AI assistant backend);
  - Phase 8 slice 1 (the frame);
  - slice 2A (Fan Overview). Its plan and ledger are under `docs/superpowers/plans/` and `.superpowers/sdd/`.
- **AI assistant slice.** Plan: `docs/superpowers/plans/2026-12-02-phase8-ai-assistant-slice.md`. Ledger, final review and fix reports: `.superpowers/sdd/2026-12-02-phase8-ai-assistant-slice/` (git-ignored, local only). It covers:
  - **"Behind this answer"** on every answer, including saved and cached ones. Six stages: question and context (with "What the model was told"), tools chosen, tools run (ms and data used, plus the raw data the model saw), answer written (model, calls, tokens), numbers checked, cached and logged. A timing bar comes from the recorded timeline. The backend stores the trace in the new `ai_query_log.trace` column.
  - **Live progress:** `POST /api/ai/query/stream` (SSE: `step` frames, then `answer` or `error`, with keepalives). The panel shows each step as it happens ("Choosing the tools to run → Running Lap times and Race result → Writing the answer → Checking every number…") and an elapsed counter. `POST /api/ai/query` still works.
  - **Follow-ups:** the last two answers go as context. They are in the cache key and never count as evidence for the number check. There is a "New topic" button.
  - **Full-page assistant at `/assistant`:** the conversation, a "Behind this answer" inspector column, and a "What the assistant can use" card (15 tools). Header nav: Overview · Assistant.
  - **"Ask about this" on every card,** sending the card's id. The server describes the card in the prompt. Lap and drivers are sent only where the card depends on them, so card answers are shared through the cache.
  - **Tools** `get_circuit_profile` (corner speed classes and full-throttle straights from a real fast lap) and `get_sector_benchmark` (sector bests and medians, ranks, ideal laps, speed-trap ranks).
  - **Knowledge topics** `classification_and_penalties` and `glossary` (9 topics).
  - **The official podium (names only)** in the session context. Without it, a "top two finishers" question spent all 4 model calls finding the drivers.
  - **Knowledge metadata** no longer feeds the number check.
- **Verified 2026-12-02:**
  - backend 557 and producer 91 tests pass; frontend 180 tests, lint, typecheck and build are clean;
  - the browser check on the local stack is green with no console errors. Screenshots: `docs/screenshots/phase8-ai-trace.png`, `phase8-ai-fullpage.png`, `phase8-ai-fullpage-dark.png`, `phase8-ai-mobile.png`. The check also re-took the older phase8 screenshots;
  - a live SSE smoke test on the local stack passed: CORS headers present, a real overload switch to the fallback, and a verified answer with 70 numbers checked;
  - golden eval: Q14 and Q21–25 pass 6/6 on `gemini-3.5-flash-lite`, all grounded. `gemini-3.8-flash` was overloaded all evening, so the primary-model eval is still open;
  - local saved examples (v4): fan 6/6, engineer 6/7 ("strongest anomalies" kept hitting "model overloaded").
- **Deferred minors** are triaged in the final review report (all "later"). The main ones:
  - test hygiene (timing-based keepalive test, a few weak assertions; `frontend/tests/TakeawaysCard.test.tsx` failed once under load, passes alone and on reruns);
  - the history block isn't delimited (self-injection only);
  - the draft isn't shared between the panel and the full page;
  - `formatArguments` doesn't handle nested values (no tool uses them);
  - the 2A items: cache finished-session Overview responses, and story copy for other races.

## Next: the remaining pages (cut scope)
Build in this order, smallest useful version first:
- **Engineer Overview:**
  - engineer takeaways (the backend is done);
  - KPI tiles;
  - a pace table;
  - strongest anomalies;
  - data trust.
- **Driver page,** from existing endpoints:
  - laps with their clean/excluded reasons;
  - stints;
  - a lap-time chart;
  - a one-lap analysis.
- **Driver Comparison** (the existing `/api/analytics/driver-comparison`).
- **Anomalies:** a list and a detail view (the existing API).
- **Replay/Telemetry page.**
- **Admin:**
  - login;
  - replay start/pause/stop (a small backend addition via `producer_commands`);
  - an anomaly-run button.

Add each new page to the header nav (`Header.tsx` NavLinks keep the query string), and give its cards an "Ask about this" button. To add a card: add a `CardId` in `api/types.ts` and `schemas/ai.py`, then add it to `CARDS` in `context.py` and to `CARD_ASKS`/`CARD_TITLES` in `cardAsks.ts`. Pages already pass `page` to the assistant (`pageOf`).

Deferred until after the owner's feedback:
- the driver rank-in-field summary;
- the track strip;
- zone-by-zone teammate gaps;
- purge and run history;
- a deep accessibility and tablet pass;
- the primary-model golden eval (when Gemini isn't overloaded).

**Offered, not yet asked:** an end-to-end interview explainer covering the pipeline and the bot's internals, with diagrams and real numbers, for example this slice's trace of the braking-points answer. Ask the owner when the interview is; if it's before Thursday, write it first.

## How to run things
- **Local stack:** `python scripts/dev.py up` (it applies migrations).
- **Backend tests:** `docker compose --profile tools run --rm --build backend-dev python -m pytest -p no:cacheprovider <paths>`. Full run: `python scripts/dev.py test`. Docker Desktop stopped once mid-session; restart it if `docker info` fails.
- **Frontend** (use the upper-case path!): `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build`.
- **Browser check:** `scripts/browser_check.py`. CORS allows only `localhost:5173`. Run with `BASE_URL=http://localhost:5173` and `CHROMIUM_ARGS` mapping localhost to host.docker.internal (see the Task 11 report). Never type free questions or press Ask buttons in the browser check: that spends Gemini quota. Use saved examples.
- **AI:**
  - `python scripts/dev.py ai-eval --model <m> --questions 14,21-25`;
  - `python scripts/dev.py ai-examples --session 11377 --persona fan|engineer [--cloud]`. These use quota, and the key comes from `.env`.
- **Review-diff snapshots without committing:** `.superpowers/sdd/<plan>/snap.sh` (a temp index plus `git commit-tree`).
