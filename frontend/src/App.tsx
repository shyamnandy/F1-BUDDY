import { Route, Routes } from "react-router";

import { Overview } from "./pages/Overview";

export default function App() {
  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 py-8">
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight">F1 Telemetry Intelligence</h1>
        <p className="text-xs text-zinc-500">Historical race data from OpenF1 (unofficial) · not live</p>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Overview />} />
        </Routes>
      </main>
    </div>
  );
}
