/**
 * The race masthead (spec §5.3, §7.3), the first thing on every page and set straight on the page, no box: the
 * place in the display face, when it was run, the race clock (large) with the lap of the total, the track status
 * with the latest race-control message, and the weather at that moment. What kind of replay it is (the honesty line)
 * is the status chip in the top corner.
 */
import type { RaceState, SessionSummary, TrackStatus, WeatherNow } from "../../api/types";
import { compass, formatDate, formatTemp } from "../../utils/format";
import { useRaceClock } from "../../hooks/useRaceClock";
import { formatClock } from "../../utils/raceClock";
import { Skeleton } from "../ui/Skeleton";

// The status colours mark the dot only: the words carry the meaning and stay in text-fg for contrast.
const STATUS: Record<TrackStatus["status"], { label: string; dot: string }> = {
  GREEN: { label: "Green flag", dot: "bg-green" },
  SC: { label: "Safety Car", dot: "bg-amber" },
  VSC: { label: "Virtual Safety Car", dot: "bg-amber" },
  RED: { label: "Red flag", dot: "bg-red" },
  CHEQUERED: { label: "Chequered flag", dot: "bg-fg" },
};

/** "2026 Race · 26 Sep 2026". */
function occasion(s: SessionSummary): string {
  const name = [s.year, s.session_name].filter((part) => part !== null).join(" ");
  return [name, formatDate(s.date_start)].filter(Boolean).join(" · ");
}

interface Reading {
  label?: string;
  value: string;
}

/** The weather at that moment as readings (Air 26.4 °C, Track 42.8 °C, Dry, Wind 1.5 m/s SW); what wasn't measured is left out. */
function weather(w: WeatherNow | null): Reading[] {
  if (!w) return [];
  const parts: Reading[] = [];
  if (w.air_temperature_c !== null) parts.push({ label: "Air", value: formatTemp(w.air_temperature_c) });
  if (w.track_temperature_c !== null) parts.push({ label: "Track", value: formatTemp(w.track_temperature_c) });
  if (w.rainfall !== null) parts.push({ value: w.rainfall ? "Rain" : "Dry" });
  if (w.wind_speed_ms !== null) {
    const from = w.wind_direction_deg !== null ? ` ${compass(w.wind_direction_deg)}` : "";
    parts.push({ label: "Wind", value: `${w.wind_speed_ms.toFixed(1)} m/s${from}` });
  }
  return parts;
}

/** The race control message arrives in capitals; read it as a sentence. */
const sentence = (text: string): string => {
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

/** How the clock runs: ticking while following a playing replay, at its speed, up to the race's final time. */
export interface ClockRun {
  ticking: boolean;
  speed: number;
  endSeconds?: number;
  /** A replay is playing and on screen: a green signal pulses by the clock. */
  signal?: boolean;
}

/** A green light that pulses (a ring swells and fades from it) while the replay plays; still under reduced motion. */
function LiveSignal() {
  return (
    <span data-testid="live-signal" className="relative inline-flex size-3.5 shrink-0 self-start mt-1.5">
      <span aria-hidden="true" className="absolute inset-0 rounded-full bg-green opacity-70 motion-safe:animate-ping" />
      <span aria-hidden="true" className="relative size-3.5 rounded-full bg-green shadow-[0_0_10px_var(--color-green)]" />
      <span className="sr-only">Replay playing</span>
    </span>
  );
}

/** The large race clock. Its own component, so its once-a-second tick re-renders only itself. */
function RaceClock({ serverSeconds, run }: { serverSeconds: number | null; run?: ClockRun }) {
  const seconds = useRaceClock({
    serverSeconds, ticking: run?.ticking ?? false, speed: run?.speed ?? 1, endSeconds: run?.endSeconds,
  });
  return (
    <p className="font-display flex items-center gap-3 text-[60px] font-bold leading-[0.9] tracking-tight">
      <span className="sr-only">Race clock</span>
      <span className="tabular">{formatClock(seconds)}</span>
      {run?.signal && <LiveSignal />}
    </p>
  );
}

function Moment({ state, clock }: { state: RaceState; clock?: ClockRun }) {
  const status = STATUS[state.track_status.status];
  const message = state.track_status.message?.message;
  const total = state.total_laps > 0 ? state.total_laps : "—";
  const readings = weather(state.weather);
  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-x-7 gap-y-2">
        <RaceClock serverSeconds={state.race_time_s} run={clock} />
        {/* "Lap 30 / 51": the lap is the number to read, the rest recedes. */}
        <p className="tabular font-display flex items-baseline gap-1.5 pb-0.5 leading-none">
          <span className="font-sans text-[13px] font-medium text-muted">Lap </span>
          <span className="text-[34px] font-bold">{state.lap > 0 ? state.lap : "—"}</span>
          <span className="text-[20px] font-medium text-muted">{` / ${total}`}</span>
        </p>
        <div className="min-w-0 pb-0.5">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <span aria-hidden="true" className={`h-3.5 w-1 rounded-full ${status.dot}`} />
            {status.label}
          </p>
          {message && (
            <p title={message} className="mt-0.5 max-w-[22rem] truncate text-[13px] text-muted">{sentence(message)}</p>
          )}
        </div>
      </div>
      <p className="tabular mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg">
        {readings.length === 0 && <span className="text-muted">Weather —</span>}
        {readings.map((r) => (
          <span key={r.label ?? r.value}>
            {r.label && <span className="text-muted">{`${r.label} `}</span>}
            {r.value}
          </span>
        ))}
      </p>
    </>
  );
}

interface Props {
  session?: SessionSummary;
  state?: RaceState;
  loading: boolean;
  /** How the race clock runs; without it the clock shows the state's race time. */
  clock?: ClockRun;
}

/** Baku (large, in the display face) beside Azerbaijan; under it, the occasion. */
function Place({ session }: { session: SessionSummary }) {
  const city = session.location ?? session.circuit_short_name;
  const country = session.country_name;
  return (
    <div>
      <p className="font-display flex flex-wrap items-baseline text-[36px] font-bold leading-none tracking-tight">
        {city ?? "—"}
        {city && country && <span className="font-sans text-[15px] font-medium tracking-normal text-muted">{`, ${country}`}</span>}
      </p>
      <p className="tabular mt-1.5 text-[13px] text-muted">{occasion(session)}</p>
    </div>
  );
}

export function RaceStrip({ session, state, loading, clock }: Props) {
  return (
    <section aria-label="Race at this moment" className="min-w-0 py-1">
      {loading ? (
        <Skeleton className="h-28 min-w-0 sm:max-w-xl" label="Loading the race" />
      ) : (
        <>
          {session && <Place session={session} />}
          {state && <Moment state={state} clock={clock} />}
        </>
      )}
    </section>
  );
}
