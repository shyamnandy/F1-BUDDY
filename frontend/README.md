# Frontend

React + TypeScript dashboard (spec §13), built with Vite and styled with Tailwind CSS. Charts use Recharts, navigation React Router, and API calls TanStack Query. Node and npm are build tools only: in production Vercel serves the built static files.

## Run it

```
npm install
npm run dev        # http://localhost:5173 (the API must be running: python scripts/dev.py up)
```

`VITE_API_BASE_URL` is the only build-time variable (default `http://localhost:8000`; see `.env.example`). The API must list the page's origin in `CORS_ORIGINS`.

## The frame

Phase 8 slice 1 (design: [docs/superpowers/specs/2026-11-30-phase8-frontend-design.md](../docs/superpowers/specs/2026-11-30-phase8-frontend-design.md)). Every page sits in the same frame:
- **Header:** the persona switch, the session picker, the driver dropdown (two drivers at most, shown as removable chips; a third replaces the oldest), the brand, the **Assistant** button (below 1280 px) and the theme button.
- **Race strip:** where and when, **Lap N / total**, race time, track status (Green flag, Safety Car, Virtual Safety Car, Red flag, Chequered flag) with the latest race-control message, the weather at that moment, and the **HISTORICAL REPLAY** badge, which is always shown.
- **Lap slider:** scrubs the race from lap 1 to the last; Safety Car, VSC and red-flag laps are shaded, with a legend. During a replay run of the session the dashboard follows the replay clock (polled every 2 s) until you scrub; **Follow replay** goes back to it.
- **Assistant:** docked on the right from 1280 px; below that, a drawer (from 768 px) or a full-screen sheet, opened from the header. It answers as the current persona, lists that persona's example questions (a saved answer shows without using quota), and sends the page, the lap and the chosen drivers with each question. One question at a time; the free-tier notice sits under the question box.

- **Assistant, in depth:** answers stream in (`POST /api/ai/query/stream`) with live progress. **Behind this answer** shows the answer's `trace` as a pipeline (question and context, tools chosen, tools run, answer written, numbers checked, cached and logged). Follow-ups send up to the last two answers as context; **New topic** drops them. Each dashboard card has an **Ask about this** button. The header's **Overview / Assistant** links switch between the dashboard and `/assistant`, a full page where the docked panel is replaced by a conversation card, an inspector column for the chosen answer, and a "What the assistant can use" list of the 15 tools. The conversation is the same on both.

If the first request takes more than 3 s, the frame says the free backend is waking up.

**Overview** (slice 1):
- the running order at the lap, from summed lap times ("Derived from lap times"): tyre and its age, stops, the gap to the leader, OUT for a retired car, and the fastest lap so far. A driver's name adds them to the header's selection; **Ask about this** asks the assistant to explain the order;
- the speed trace of the first chosen driver on that lap (at most 2,000 points: the API downsamples beyond that, and placeholder readings appear as gaps);
- pipeline status (API, database, Kafka broker, consumer with lag, producer, latest replay), polled every 5 s.

**Fan Overview** (slice 2A), top to bottom, two columns on wide screens:
- **Key takeaways** and **Result** (official podium, full classification on request);
- **Race story** (key moments by lap) and the **Running order**; selecting a takeaway or moment moves the whole dashboard to its lap and cars;
- **Positions** and **Gap to the leader** charts (the top five finishers, or the selected drivers), each with a "Show as table" view;
- **Highlights** (fastest lap, top speed, biggest gain) and **Tyre strategy**;
- **Teammate battles** (closest finish first) and **Sector times** (heat map, best or median).

It reads `/api/sessions/{key}/takeaways`, `/results`, `/story`, `/race-progress` and `/sectors`.

**Engineer Overview** (`/?persona=engineer`): data at a glance (clean laps, race periods, anomalies, telemetry samples), **Race pace** (best and median clean lap, rank, gap to the quickest median, consistency; sortable), the running order, the speed trace of the chosen driver, the strongest anomalies and data trust. It reads `/api/sessions/{key}/pace`.

**Other pages** (the persona switch changes only the Overview; these show the same material for both). Every route keeps `?session=`, `?drivers=` and `?lap=` in the link:
- **Driver** (`/driver?drivers=63&lap=30`): summary, lap-times chart (select a lap), laps table, stints, and the chosen lap in detail (speed, throttle, brake and gear against distance, braking zones). Without a driver it offers a picker.
- **Compare** (`/compare?drivers=63,3`): two drivers' laps (fastest clean, same lap or median clean), delta over the lap, speed, throttle and brake traces (the second driver dashed), where the time went, and corner by corner.
- **Anomalies** (`/anomalies`) and **Anomaly detail** (`/anomalies/:id`): filterable, paged list of detected anomalies with severity; the detail explains the method and shows the speed against the baseline where the type has one.
- **Replay** (`/replay`): replay status (producer, run, checkpoint, persisted rows, consumer) and the chosen driver's telemetry on the lap.
- **Admin** (`/admin`): the page is public; signed out it shows only the sign-in. With the admin password (kept in memory, sessionStorage as the fallback) it starts and stops replays and runs anomaly detection.

Screenshots: `docs/screenshots/phase8-s3-*.png` (made by `scripts/browser_check.py`).

## Personas and themes

- **Fan** (the default) and **Race Engineer**. One switch drives the dashboard and the assistant; the choice is remembered in the browser and put in the URL.
- **Pit Wall** (dark) and **Paddock** (light). The theme follows the device until you flip the sun/moon button; that choice is remembered.
- If browser storage is blocked (Safari private mode), both switches still work for the visit.

## URL parameters

Views are shareable, e.g. `/?session=11377&persona=engineer&lap=33&drivers=3,63&theme=dark`.

| Parameter | Meaning |
|---|---|
| `session` | Session key. Default: the newest session in the database |
| `persona` | `fan` or `engineer`. Wins over the remembered choice |
| `lap` | The lap every card shows (1 to the last). Default: the last lap, or the replay clock during a run |
| `drivers` | Up to two car numbers, comma-separated, in the order chosen |
| `theme` | `light` or `dark`. Overrides the device and the remembered choice; flipping the theme button drops it |

Changing the session or the drivers adds a history entry, so Back undoes it; scrubbing the lap replaces the entry. Invalid values are ignored.

## Checks

```
npm run lint
npm run typecheck
npm test           # Vitest + React Testing Library, API stubbed with real response shapes
npm run build
```

CI runs all four. On Windows, run them from a path with an upper-case drive letter (`C:\…`): a lower-case `c:\…` working directory makes Vitest load itself twice and fail with "failed to find the current suite". See CHALLENGES.md.

**Browser check** on the real race, in the Playwright container ([scripts/browser_check.py](../scripts/browser_check.py)); the result is in [docs/verification-notes.md](../docs/verification-notes.md) §13:

```
CORS_ORIGINS=http://localhost:5173,http://host.docker.internal:5173 python scripts/dev.py up
# Vite refuses unknown Host headers, so allow the container's name for the host:
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=host.docker.internal VITE_API_BASE_URL=http://host.docker.internal:8000 npx vite --host 0.0.0.0 --port 5173 --strictPort
MSYS_NO_PATHCONV=1 docker run --rm --ipc=host -v "C:/dev/F1-BUDDY/docs/screenshots:/out" -v "C:/dev/F1-BUDDY/scripts:/scripts" mcr.microsoft.com/playwright/python:v1.65.2-noble sh -c "pip install -q playwright==1.65.2; python /scripts/browser_check.py"
```
