# Frontend

React + TypeScript dashboard (spec §13), built with Vite and styled with Tailwind CSS. Charts use Recharts, navigation React Router, and API calls TanStack Query. Node and npm are build tools only: in production Vercel serves the built static files.

## Run it

```
npm install
npm run dev        # http://localhost:5173 (the API must be running: python scripts/dev.py up)
```

`VITE_API_BASE_URL` is the only build-time variable (default `http://localhost:8000`; see `.env.example`). The API must list the page's origin in `CORS_ORIGINS`.

## Pages

Phase 4 (walking skeleton) has one page, **Overview**:
- a session picker (sessions in the database);
- driver and lap pickers;
- the speed trace for the chosen lap (at most 2,000 points: the API downsamples beyond that, and placeholder readings appear as gaps);
- pipeline status (API, database, Kafka broker, consumer with lag, producer, latest replay), polled every 5 s.

If the first request takes more than 3 s, the page says the free backend is waking up. The remaining pages arrive in Phase 8.

## Checks

```
npm run lint
npm run typecheck
npm test           # Vitest + React Testing Library, API stubbed with real response shapes
npm run build
```

CI runs all four. On Windows, run them from a path with an upper-case drive letter (`C:\…`): a lower-case `c:\…` working directory makes Vitest load itself twice and fail with "failed to find the current suite". See CHALLENGES.md.
