# Handoff: Phase 8 after slice 2A

Updated: 2026-12-02. Written so a fresh Claude Code chat can continue without the earlier conversation. Memory
(`MEMORY.md`) holds the owner's standing rules; this file holds where the work stands.

## Hard rules (owner)
- **Never commit or push.** The owner commits everything. Leave changes in the working tree.
- **$0 hosting, no payment card anywhere.** Gemini free tier only; the key stays in `.env` (never exported, never printed).
- **Deadline: Thursday 3 Dec 2026, night.** Complete UI by Wednesday night; Thursday = the owner's feedback + fixes.
- **The AI assistant is the selling point.** The owner is interviewing at Motorq (the design is inspired by FuseAI;
  inspiration only, no copying). When scope must shrink, cut other pages before assistant work.
- **Rhythm:** finish one slice, then STOP and give a clear "SLICE X DONE" signal with what to commit and a kickoff
  prompt for a new chat. Update this file at the end of every slice.
- **Own design:** build the UI my own way first (the owner shared a bento screenshot and then said NOT to use it); the
  owner gives changes after the whole UI exists.
- Run `graphify update .` once at the end of each slice (not per task).

## Production (live since 2026-12-01)
- Frontend https://f1-buddy.vercel.app · API https://f1-buddy.onrender.com (API + consumer + producer in one Render
  free container) · Supabase Postgres · Aiven Kafka · cron-job.org keep-alive. Guide: `docs/deployment.md`.
- Race 11377 (2026 Azerbaijan GP) fully loaded; anomaly detection and all 13 example answers saved on production.
- Vercel and Render redeploy on every push to main. **After a backend change that adds a migration, run
  `python scripts/dev.py migrate --cloud`.** Example answers must be regenerated on production after an
  `ANSWER_VERSION` bump: `python scripts/dev.py ai-examples --session 11377 --persona fan --cloud` (and `engineer`).
- Open Phase 9 item: Render peak memory reading (owner checks the Metrics tab).

## Done
- Phases 0–7 (pipeline, analytics, anomalies, AI assistant backend). Phase 8 slice 1 (the frame: header, race strip,
  lap slider, running order, speed trace, docked assistant, persona and theme switches).
- **Slice 2A (Fan Overview)** — plan `docs/superpowers/plans/2026-12-01-phase8-slice2a-fan-overview.md`, ledger
  `.superpowers/sdd/2026-12-01-phase8-slice2a-fan-overview/progress.md`. Endpoints `/race-progress`, `/sectors`,
  `/story`, `/takeaways?persona=`; cards Takeaways, Result, Race story, Position chart, Gap chart, Highlights, Tyre
  strategy, Teammate battles, Sector heat map; linked views via `frontend/src/state/evidence.ts`.
  Verified 2026-12-02: backend 491 + producer 91 tests pass; frontend 131 tests, lint, typecheck, build clean;
  headless browser check clean (`docs/screenshots/phase8-s2a-fan.png`). No new migration, so after the owner pushes,
  Render and Vercel just redeploy. Deferred minor items (for later slices) are triaged in
  `.superpowers/sdd/2026-12-01-phase8-slice2a-fan-overview/final-review-report.md` (git-ignored, local only); the main
  ones: cache finished-session Overview responses and group stints once in `progress_points` (Render CPU), story copy
  for DSQ/DNS/'penalty served' in other races, Highlights parsing the gain from takeaway text.

## Next: the AI assistant slice (top priority)
Write a plan (superpowers:writing-plans) and execute it (superpowers:subagent-driven-development, Sonnet builders,
batched Sonnet reviews, one Opus final review). Scope agreed with the owner:
1. **"Behind this answer" panel:** the pipeline per answer — question + context → tools chosen → tools run (Python
   analytics on Postgres, with timings) → answer → grounding check (every number verified) → cached/logged; model,
   fallback, tokens, latency, cache hit. Data already returned by `POST /api/ai/query` (`tool_calls`, `grounding`,
   `usage`, `model`, `fallback_used`, `cached`).
2. **Follow-up questions:** send the last 1–2 Q&A pairs as context; the cache key must cover them.
3. **Full-page Assistant** route (`/assistant`).
4. **"Ask about this" on every card,** sending the card's context.
5. **Live progress while waiting** ("Choosing tools… Running lap analysis… Checking numbers…").
6. **Knowledge additions:** (a) circuit profile derived from data (per-turn speed class from actual minimum speeds,
   full-throttle straights) as a new tool; (b) a sector/field-benchmark tool reusing `/sectors` analytics; (c) a
   classification-and-penalties topic (time penalties, track limits, post-race decisions, 90% rule, points); (d) a fan
   glossary topic. Deferred: team radio (OpenF1 audio only), full FIA rulebook RAG, cross-season history.
7. **Golden eval** on the primary model when quota allows; fix weak answers. Bump `ANSWER_VERSION` if prompts or tool
   formats change, then regenerate example answers locally and on production.
8. Offered: an end-to-end interview explainer (pipeline + bot internals, diagrams, real numbers). Ask the owner when
   the interview is; if before Thursday, write it first.

## After that (cut scope, by Wednesday night)
Engineer Overview (engineer takeaways — backend done —, KPI tiles, pace table, strongest anomalies, data trust) ·
Driver page from existing endpoints (laps with clean/excluded reasons, stints, lap-time chart, one-lap analysis) ·
Driver Comparison (existing `/api/analytics/driver-comparison`) · Anomalies list + detail (existing API) ·
Replay/Telemetry page · Admin: login + replay start/pause/stop (small backend addition via `producer_commands`) +
anomaly-run button.
Deferred until after the owner's feedback: driver rank-in-field summary, track strip, zone-by-zone teammate gaps,
purge/run history, deep accessibility/tablet pass.

## How to run things
- Local stack: `python scripts/dev.py up`. Backend tests: `docker compose --profile tools run --rm --build backend-dev
  python -m pytest -p no:cacheprovider <paths>`. Full: `python scripts/dev.py test`.
- Frontend (upper-case path!): `cd C:\dev\F1-BUDDY\frontend; npm run lint; npm run typecheck; npm test; npm run build`.
- Browser check: `scripts/browser_check.py` (docstring has the Vite + Playwright container commands; `BASE_URL`
  overrides the target, e.g. the live Vercel URL).
- Review-diff snapshots without committing: `.superpowers/sdd/<plan>/snap.sh` (temp index + `git commit-tree`).
