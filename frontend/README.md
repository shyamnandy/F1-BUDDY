# 🖥️ Frontend

> **The race dashboard.** A React + TypeScript app that follows the replay lap by lap, charts every car, shows what the anomaly detector flagged, and puts an AI race engineer one click away on every page. In production it's static files on Vercel, plus one tiny serverless function that relays Gemini calls.

⚛️ React 19 · 🟦 TypeScript · ⚡ Vite · 🎨 Tailwind CSS 4 · 📈 Recharts · 🔄 TanStack Query · 🧭 React Router · 🧪 Vitest

---

## 🚀 Run it

```bash
npm install
npm run dev        # → http://localhost:5173  (the API must be running: python scripts/dev.py up)
```

`VITE_API_BASE_URL` is the only build-time variable (default `http://localhost:8000`). The API must list the page's origin in `CORS_ORIGINS`.

---

## 🖼️ The frame

Every page sits in the same frame ([`AppShell.tsx`](src/components/layout/AppShell.tsx)):

```
┌────────────┬──────────────────────────────────────────────┬──────────────────┐
│  SIDEBAR   │  🏁 Race masthead          Live│Full  Fan│Eng │   🤖 ASSISTANT   │
│            │  Baku · 1:12:04 · Lap 30/51 · 🟡 Safety Car  │                  │
│  Overview  │  ───────●───────────────────── lap slider ── │  example Qs      │
│  Driver    │ ┌──────────┐ ┌──────────┐ ┌──────────┐       │  conversation    │
│  Compare   │ │  card    │ │  card    │ │  card    │       │  Behind this     │
│  Anomalies │ │ ✨ Ask   │ │          │ │          │       │  answer          │
│  Assistant │ └──────────┘ └──────────┘ └──────────┘       │                  │
│  ─────     │        12-column card grid, scrolls          │  [ ask… ]        │
│  Replay    │                                              │                  │
│  Admin     │                                              │                  │
└────────────┴──────────────────────────────────────────────┴──────────────────┘
   ≥ xl: three columns  ·  lg: sidebar becomes a rail, assistant a drawer  ·  < lg: both are drawers
```

| Part | What it shows |
|---|---|
| 🧭 **Sidebar** | The pages. Race, persona, theme and lap travel with you; **each page keeps its own driver picks** |
| 🏁 **Race masthead** | Where and when, the race clock with **Lap N / total**, track status (🟢 Green · 🟡 SC · 🟡 VSC · 🔴 Red · 🏁 Chequered) with the latest race-control message, weather at that moment |
| 🎛️ **Corner controls** | **Live / Full race** · **Fan / Race Engineer** · theme · assistant button, with the replay status chip below |
| 🎚️ **Lap slider** | Scrub lap 1 → last; SC, VSC and red-flag laps shaded. During a replay it follows the replay clock until you scrub |
| 🤖 **Assistant** | Docked from `xl`, a drawer or full-screen sheet below that |

⏰ If the first request takes more than 3 s, the frame says the free backend is waking up.

### ⏱️ Live vs Full race

| | 🔴 **Live** (default) | 🏁 **Full race** |
|---|---|---|
| What you see | The race only **up to the lap on screen**, as if it were still running | Everything, the chequered flag included |
| Cards | Later data is cut; result-only cards are **locked** | All open |
| Assistant | Questions are sent with `cutoff_lap`, so answers can't spoil the ending | No cutoff |
| At the flag | Switches to Full race automatically | |

---

## 📄 Pages

| Page | Route | What's on it |
|---|---|---|
| 🏁 **Overview: Fan** | `/` | Key takeaways · result · race story · running order · positions and gap charts · highlights · tyre strategy · teammate battles · sector heat map |
| 🔧 **Overview: Engineer** | `/?persona=engineer` | Data at a glance · race pace table (sortable) · running order · speed trace · strongest anomalies · data trust |
| 👤 **Driver** | `/driver?drivers=63` | Summary · lap-times chart · laps table · stints · the chosen lap in detail (speed, throttle, brake, gear vs distance, braking zones) |
| ⚔️ **Compare** | `/compare?drivers=63,3` | VS cards · rivalries in this race · head-to-head · laps compared (fastest clean, same lap or median clean) · delta · traces · where the time went · corner by corner |
| 🚨 **Anomalies** | `/anomalies`, `/anomalies/:id` | Filterable, paged list with severity; detail explains the method and plots speed against the baseline |
| 🤖 **Assistant** | `/assistant` | Full-page conversation with an inspector column and *What the assistant can use* (the 15 tools) |
| 📡 **Replay** | `/replay` | The stream strip (producer → Kafka → consumer → analysis, with real rates), replay status, telemetry as it streamed |
| 🔐 **Admin** | `/admin` | Sign in, then start/stop replays and run anomaly detection |

The persona switch changes only the Overview; the other pages show the same material for both.

---

## 🤖 The assistant, in the UI

```
  ❓ you ask (or tap ✨ Ask about this on any card)
        ↓  persona + page + lap + drivers + up to 2 previous answers
  📡 POST /api/ai/query/stream  →  live progress steps
        ↓
  💬 the answer  →  🔍 Behind this answer:
        question & context → tools chosen → tools run → answer written → numbers checked → cached & logged
```

- 💡 **Example questions** per persona; a saved answer appears instantly and uses no quota.
- 🔁 **Follow-ups** carry the last two answers as context; **New topic** drops them.
- ✨ **Ask about this** on every card asks about that card.
- One question at a time; the free-tier notice sits under the question box.

---

## 🎨 Personas and themes

| | Options | Remembered |
|---|---|---|
| 🎭 Persona | 🧑‍🤝‍🧑 **Fan** (default) · 🔧 **Race Engineer** | Browser + URL. One switch drives the dashboard and the assistant |
| 🌗 Theme | ☀️ **Paper** (light) · ☕ **Espresso** (dark) | Browser, until a link says otherwise |

If browser storage is blocked (Safari private mode), both switches still work for the visit.

---

## 🔗 Shareable URLs

`/?session=11377&persona=engineer&lap=33&drivers=3,63&theme=dark&view=full`

| Param | Meaning |
|---|---|
| `session` | Session key. Default: the newest session in the database |
| `persona` | `fan` or `engineer`. Wins over the remembered choice |
| `lap` | The lap every card shows. Default: the last lap, or the replay clock during a run |
| `drivers` | Up to two car numbers, in the order chosen. Belongs to the page it's on |
| `theme` | `light` or `dark`. Overrides the device and the remembered choice |
| `view` | `full` for Full race. Live is the default and isn't written |

Changing the session or drivers adds a history entry (Back undoes it); scrubbing the lap replaces it. Invalid values are ignored.

---

## 📁 What's inside

```
frontend/
├── api/gemini.ts          # 🌏 Vercel Function: Gemini relay (US region), shared-secret, Google-only
├── src/
│   ├── api/               # 🔌 typed client, retry, response types
│   ├── hooks/             # 🔄 TanStack Query hooks, race clock, "slow request" detector
│   ├── state/             # 🧠 URL state, view (Live/Full), cut, persona/theme, assistant, per-page drivers
│   ├── pages/             # 📄 one file per route
│   ├── components/
│   │   ├── layout/        #    sidebar, header, nav, status chip, view switch
│   │   ├── race/          #    masthead, lap slider, running order, driver picker
│   │   ├── overview/      #    fan cards: takeaways, story, charts, tyres, sectors
│   │   ├── engineer/      #    pace table, KPIs, data trust
│   │   ├── driver/ compare/ anomalies/ replay/ admin/
│   │   ├── assistant/     #    panel, conversation, composer, Behind this answer
│   │   ├── stream/        #    pipeline stream strip
│   │   └── ui/            #    card, badge, skeleton, segmented control, locked card…
│   └── utils/             # formatting, colours, race clock, rivalries, stream rates
├── tests/                 # 🧪 Vitest + Testing Library, API stubbed with real response shapes
└── vercel.json            # SPA rewrites + relay route, pinned to iad1
```

### 🌏 Why there's a serverless function here

Google refuses most Gemini calls from Render's Singapore IPs ("User location is not supported"). [`api/gemini.ts`](api/gemini.ts) runs on Vercel in the US and forwards the backend's Gemini requests unchanged. It is **not an open proxy**: it needs a shared secret header, only reaches `generativelanguage.googleapis.com`, and forwards only the headers Google needs. Details in the [deployment guide](../docs/deployment.md#7a-gemini-relay-render-cant-call-gemini-directly).

---

## ✅ Checks

```bash
npm run lint
npm run typecheck
npm test           # Vitest + React Testing Library
npm run build
```

CI runs all four.

> ⚠️ **Windows gotcha:** run them from a path with an upper-case drive letter (`C:\…`). From `c:\…` Vitest loads itself twice and fails with *"failed to find the current suite"*. See [CHALLENGES.md](../docs/CHALLENGES.md).

<details>
<summary>🎭 <b>Browser check on the real race (Playwright)</b></summary>

[`scripts/browser_check.py`](../scripts/browser_check.py) drives the real app in the Playwright container and saves screenshots to `docs/screenshots/`; results are in [verification-notes §13](../docs/verification-notes.md).

```bash
CORS_ORIGINS=http://localhost:5173,http://host.docker.internal:5173 python scripts/dev.py up
# Vite refuses unknown Host headers, so allow the container's name for the host:
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=host.docker.internal VITE_API_BASE_URL=http://host.docker.internal:8000 npx vite --host 0.0.0.0 --port 5173 --strictPort
MSYS_NO_PATHCONV=1 docker run --rm --ipc=host -v "C:/dev/F1-BUDDY/docs/screenshots:/out" -v "C:/dev/F1-BUDDY/scripts:/scripts" mcr.microsoft.com/playwright/python:v1.65.2-noble sh -c "pip install -q playwright==1.65.2; python /scripts/browser_check.py"
```

</details>
