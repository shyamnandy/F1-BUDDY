/**
 * The race strip (spec §5.3, §7.3): where and when, the race clock (large) and the lap of the total, the track
 * status with the latest race-control message and the weather at that moment. What kind of replay it is (the
 * honesty line) is the top bar's status chip.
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

/** "Baku, Azerbaijan". */
const place = (s: SessionSummary): string =>
  [s.location, s.country_name].filter(Boolean).join(", ") || s.circuit_short_name || "—";

/** "2026 Race · 26 Sep 2026". */
function occasion(s: SessionSummary): string {
  const name = [s.year, s.session_name].filter((part) => part !== null).join(" ");
  return [name, formatDate(s.date_start)].filter(Boolean).join(" · ");
}

/** "Air 26.4 °C · Track 42.8 °C · Dry · Wind 1.5 m/s SW", leaving out what wasn't measured. */
function weather(w: WeatherNow | null): string {
  if (!w) return "Weather —";
  const parts: string[] = [];
  if (w.air_temperature_c !== null) parts.push(`Air ${formatTemp(w.air_temperature_c)}`);
  if (w.track_temperature_c !== null) parts.push(`Track ${formatTemp(w.track_temperature_c)}`);
  if (w.rainfall !== null) parts.push(w.rainfall ? "Rain" : "Dry");
  if (w.wind_speed_ms !== null) {
    const from = w.wind_direction_deg !== null ? ` ${compass(w.wind_direction_deg)}` : "";
    parts.push(`Wind ${w.wind_speed_ms.toFixed(1)} m/s${from}`);
  }
  return parts.length ? parts.join(" · ") : "Weather —";
}

const CHIP = "inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-[13px] "
  + "font-semibold text-fg";

/** How the clock runs: ticking while following a playing replay, at its speed, up to the race's final time. */
export interface ClockRun {
  ticking: boolean;
  speed: number;
  endSeconds?: number;
}

/** The large race clock. Its own component, so its once-a-second tick re-renders only itself. */
function RaceClock({ serverSeconds, run }: { serverSeconds: number | null; run?: ClockRun }) {
  const seconds = useRaceClock({
    serverSeconds, ticking: run?.ticking ?? false, speed: run?.speed ?? 1, endSeconds: run?.endSeconds,
  });
  return (
    <p className="text-[30px] font-bold leading-none tracking-tight">
      <span className="sr-only">Race clock</span>
      <span className="tabular">{formatClock(seconds)}</span>
    </p>
  );
}

function Moment({ state, clock }: { state: RaceState; clock?: ClockRun }) {
  const status = STATUS[state.track_status.status];
  const message = state.track_status.message?.message;
  const total = state.total_laps > 0 ? state.total_laps : "—";
  return (
    <>
      <div className="flex items-baseline gap-3">
        <RaceClock serverSeconds={state.race_time_s} run={clock} />
        <p className="tabular text-[15px] font-semibold">{`Lap ${state.lap > 0 ? state.lap : "—"} / ${total}`}</p>
      </div>
      <div className="min-w-0">
        <span className={CHIP}>
          <span aria-hidden="true" className={`size-2 rounded-full ${status.dot}`} />
          {status.label}
        </span>
        {message && (
          <p title={message} className="mt-1 max-w-[20rem] truncate text-[13px] text-muted">{message}</p>
        )}
      </div>
      <p className="tabular text-[13px] text-fg">{weather(state.weather)}</p>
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

export function RaceStrip({ session, state, loading, clock }: Props) {
  return (
    <section aria-label="Race at this moment" className="flex flex-wrap items-center gap-x-8 gap-y-3 py-3">
      {loading ? (
        <Skeleton className="h-11 min-w-0 flex-1 sm:max-w-2xl" label="Loading the race" />
      ) : (
        <>
          {session && (
            <div>
              <p className="text-[15px] font-semibold">{place(session)}</p>
              <p className="tabular text-[13px] text-muted">{occasion(session)}</p>
            </div>
          )}
          {state && <Moment state={state} clock={clock} />}
        </>
      )}
    </section>
  );
}
