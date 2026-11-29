import { useState } from "react";

import { PipelineStatus } from "../components/PipelineStatus";
import { SpeedChart } from "../components/SpeedChart";
import { useDrivers, useHealth, useLapTelemetry, useLaps, useSessions } from "../hooks/queries";
import { useSlow } from "../hooks/useSlow";
import { formatLapTime, teamColour } from "../utils/format";

const selectClass =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-400";

function ErrorNote({ error }: { error: Error | null }) {
  return error ? <p role="alert" className="text-sm text-rose-400">{error.message}</p> : null;
}

export function Overview() {
  const health = useHealth();
  const waking = useSlow(health.isPending);
  const sessions = useSessions();
  const [chosenSession, setChosenSession] = useState<number>();
  const sessionKey = chosenSession ?? sessions.data?.items[0]?.session_key;
  const [driverNumber, setDriverNumber] = useState<number>();
  const [lapNumber, setLapNumber] = useState<number>();
  const drivers = useDrivers(sessionKey);
  const laps = useLaps(sessionKey, driverNumber);
  const telemetry = useLapTelemetry(sessionKey, driverNumber, lapNumber);
  const driver = drivers.data?.find((d) => d.driver_number === driverNumber);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        {waking && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Waking up the backend (free hosting, up to about a minute)…
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1 text-xs text-zinc-400">
            <span>Session</span>
            <select className={selectClass} value={sessionKey ?? ""} onChange={(e) => {
              setChosenSession(Number(e.target.value));
              setDriverNumber(undefined);
              setLapNumber(undefined);
            }}>
              {sessions.data?.items.map((s) => (
                <option key={s.session_key} value={s.session_key}>
                  {s.year} {s.location} · {s.session_name}
                </option>
              ))}
            </select>
          </label>

          {drivers.data ? (
            <label className="space-y-1 text-xs text-zinc-400">
              <span>Driver</span>
              <select className={selectClass} value={driverNumber ?? ""} onChange={(e) => {
                setDriverNumber(e.target.value ? Number(e.target.value) : undefined);
                setLapNumber(undefined);
              }}>
                <option value="">Choose a driver</option>
                {drivers.data.map((d) => (
                  <option key={d.driver_number} value={d.driver_number}>
                    {d.driver_number} {d.name_acronym} · {d.team_name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            sessionKey !== undefined && <p className="self-end text-sm text-zinc-500">Loading drivers…</p>
          )}

          {laps.data && (
            <label className="space-y-1 text-xs text-zinc-400">
              <span>Lap</span>
              <select className={selectClass} value={lapNumber ?? ""}
                onChange={(e) => setLapNumber(e.target.value ? Number(e.target.value) : undefined)}>
                <option value="">Choose a lap</option>
                {laps.data.map((l) => (
                  <option key={l.lap_number} value={l.lap_number}>
                    Lap {l.lap_number} · {formatLapTime(l.lap_duration)}{l.is_pit_out_lap ? " · out-lap" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <ErrorNote error={sessions.error ?? drivers.error ?? laps.error ?? telemetry.error} />

        {telemetry.data && driver ? (
          <SpeedChart telemetry={telemetry.data} driverLabel={driver.name_acronym ?? String(driver.driver_number)}
            colour={teamColour(driver.team_colour)} />
        ) : (
          <div className="grid h-80 place-items-center rounded-xl border border-dashed border-zinc-800 text-sm text-zinc-500">
            {telemetry.isFetching ? "Loading telemetry…" : "Choose a driver and a lap to see the speed trace."}
          </div>
        )}
      </div>
      <PipelineStatus />
    </div>
  );
}
