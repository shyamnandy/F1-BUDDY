/**
 * The status chip (spec §7.1): says what the race on screen is. "Live replay · Baku 2026 · Lap 9/51" while a run of
 * this session plays, "Replay paused", "Race finished" at the last lap, and otherwise
 * "Historical replay". It is the site's honesty line: the race is a recording, never called live without "replay".
 */
import { Link } from "react-router";

import type { RaceState, ReplayStatus, SessionSummary } from "../../api/types";
import { usePageSearch } from "../../state/pageDrivers";

const PLAYING = new Set(["STARTING", "RUNNING", "STOPPING"]);

export function chipText(status: ReplayStatus | undefined, state: RaceState | undefined,
  session: SessionSummary | undefined): { label: string; live: boolean } {
  // Only a run of the race on screen counts; without a race there is nothing to call live.
  const run = state && status?.run?.session_key === state.session_key ? status.run : null;
  // The race on screen is over at its last lap; an earlier lap is history, even after a run has completed.
  const finished = state !== undefined && state.total_laps > 0 && state.lap >= state.total_laps;
  if (finished) return { label: "Race finished", live: false };
  if (run?.status === "PAUSED") return { label: "Replay paused", live: false };
  if (run && state && PLAYING.has(run.status)) {
    const place = [session?.location ?? session?.circuit_short_name, session?.year].filter(Boolean).join(" ");
    const lap = `Lap ${state.lap > 0 ? state.lap : "—"}/${state.total_laps}`;  // lap 0: before lights-out
    return { label: ["Live replay", place, lap].filter(Boolean).join(" · "), live: true };
  }
  return { label: "Historical replay", live: false };
}

const CHIP = "inline-flex max-w-[18rem] items-center gap-1.5 rounded-full px-1 py-0.5 text-[12px] font-medium "
  + "text-muted hover:text-fg";

export function StatusChip({ status, state, session }:
  { status?: ReplayStatus; state?: RaceState; session?: SessionSummary }) {
  const { label, live } = chipText(status, state, session);
  const searchFor = usePageSearch();  // the Replay page's own drivers, not this page's
  return (
    <Link to={{ pathname: "/replay", search: searchFor("/replay") }} data-testid="status-chip" className={`${CHIP} transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
      title={live ? "A recorded race, streamed through the pipeline as if live." : "Recorded race data from OpenF1."}>
      {/* The dot repeats the words (red and pulsing while live); it never carries the state alone. */}
      <span aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${live ? "motion-safe:animate-pulse bg-red" : "bg-muted"}`} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
