/**
 * The live hero band (spec §7.4), on every page under the top bar, set straight on the canvas: what kind of moment
 * this is (a pulsing live-replay signal while a replay plays and is followed), the place and occasion, the switches;
 * then a one-sentence read of the race that rewrites itself each lap, beside the race clock, the lap, the track
 * status and the weather. Faint signal rings sit behind it, and swell while the replay plays.
 */
import type { ReactNode } from "react";

import type { Driver, RaceState, SessionSummary, WeatherNow } from "../../api/types";
import { useRaceClock } from "../../hooks/useRaceClock";
import { raceHeadline } from "../../utils/headline";
import { compass, formatDate, formatTemp } from "../../utils/format";
import { formatClock } from "../../utils/raceClock";
import { TRACK_STATUS } from "../race/trackStatus";
import { Eyebrow } from "../ui/Eyebrow";
import { SignalRings } from "../ui/SignalRings";
import { Skeleton } from "../ui/Skeleton";
import { Stat, StatRow } from "../ui/Stat";

/** How the race clock runs: ticking while following a playing replay, at its speed, up to the race's final time. */
export interface ClockRun {
  ticking: boolean;
  speed: number;
  endSeconds?: number;
  /** A replay is playing and on screen: the eyebrow's signal pulses and the rings swell. */
  signal?: boolean;
}

/** The eyebrow's first words: never "Live" alone, the race is a recording played back. */
export function heroEyebrow({ playing, live }: { playing: boolean; live: boolean }): string {
  if (playing) return "Live replay";
  return live ? "Lap by lap" : "Full race";
}

/** "2026 Race · 26 Sep 2026". */
function occasion(s: SessionSummary): string {
  const name = [s.year, s.session_name].filter((part) => part !== null).join(" ");
  return [name, formatDate(s.date_start)].filter(Boolean).join(" · ");
}

/** The weather at that moment as readings (Air 26.4 °C, Track 42.8 °C, Dry, Wind 1.5 m/s SW). */
function weather(w: WeatherNow | null): { label?: string; value: string }[] {
  if (!w) return [];
  const parts: { label?: string; value: string }[] = [];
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

/** The race clock's digits. Its own component, so its once-a-second tick re-renders only itself. */
function ClockDigits({ serverSeconds, run }: { serverSeconds: number | null; run?: ClockRun }) {
  const seconds = useRaceClock({
    serverSeconds, ticking: run?.ticking ?? false, speed: run?.speed ?? 1, endSeconds: run?.endSeconds,
  });
  return <>{formatClock(seconds)}</>;
}

function Figures({ state, clock }: { state: RaceState; clock?: ClockRun }) {
  const status = TRACK_STATUS[state.track_status.status];
  const message = state.track_status.message?.message;
  const readings = weather(state.weather);
  return (
    <div className="min-w-0">
      <StatRow label="The race in figures" className="gap-x-7">
        <Stat label="Race clock" value={<ClockDigits serverSeconds={state.race_time_s} run={clock} />} />
        <Stat label="Lap" value={<>{state.lap > 0 ? state.lap : "—"}<span className="text-[20px] text-muted">{` / ${state.total_laps > 0 ? state.total_laps : "—"}`}</span></>} />
        <div className="flex min-w-0 flex-1 basis-44 flex-col border-t border-current/15 pt-3">
          <dt className="sr-only">Track status </dt>
          <dd className="flex items-center gap-2 text-[16px] font-medium leading-[40px]">
            <span aria-hidden="true" className={`h-4 w-1 rounded-full ${status.dot}`} />
            {status.label}
          </dd>
          {message && (
            <dd title={message} className="mt-1.5 max-w-[20rem] truncate text-[13px] text-muted">{sentence(message)}</dd>
          )}
        </div>
      </StatRow>
      <p className="tabular mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {readings.length === 0 && <span className="text-muted">Weather —</span>}
        {readings.map((r) => (
          <span key={r.label ?? r.value}>
            {r.label && <span className="text-muted">{`${r.label} `}</span>}
            {r.value}
          </span>
        ))}
      </p>
    </div>
  );
}

interface Props {
  session?: SessionSummary;
  state?: RaceState;
  drivers?: Driver[];
  loading: boolean;
  /** How the race clock runs; without it the clock shows the state's race time. */
  clock?: ClockRun;
  /** Live mode (the dashboard knows only the laps so far). */
  live?: boolean;
  /** The switches on the right of the eyebrow row: Live / Full race and the status chip. */
  corner?: ReactNode;
}

export function HeroBand({ session, state, drivers, loading, clock, live = false, corner }: Props) {
  const playing = clock?.signal ?? false;
  const city = session?.location ?? session?.circuit_short_name ?? null;
  const place = city && session?.country_name ? `${city}, ${session.country_name}` : city;
  return (
    <section aria-label="Race at this moment" className="relative isolate min-w-0 pt-7 pb-2">
      <div aria-hidden="true" className="pointer-events-none absolute -right-44 -top-52 -z-10 hidden size-[520px] opacity-70 @3xl:block">
        <SignalRings active={playing} className="size-full" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Eyebrow tone={playing ? "live" : "accent"} className="text-fg">
          {[heroEyebrow({ playing, live }), place, session && occasion(session)].filter(Boolean).join(" · ")}
        </Eyebrow>
        {corner && <div className="flex flex-wrap items-center gap-2">{corner}</div>}
      </div>
      {loading ? (
        <Skeleton className="mt-5 h-28 min-w-0 sm:max-w-xl" label="Loading the race" />
      ) : state && (
        <div className="mt-5 grid items-end gap-x-12 gap-y-6 @[80rem]:grid-cols-[minmax(0,1fr)_minmax(0,auto)]">
          <p aria-live="polite" className="max-w-[24ch] text-[clamp(30px,3vw,44px)] font-light leading-[1.08] tracking-[-0.02em]">
            {raceHeadline(state, drivers, city ?? "Baku")}
          </p>
          <Figures state={state} clock={clock} />
        </div>
      )}
    </section>
  );
}
