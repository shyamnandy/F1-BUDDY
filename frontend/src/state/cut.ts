/**
 * Live mode's client-side cut (spec §7.4): the race as it stood at the end of lap N, for the data the server sends
 * whole (race progress, the story) and for the teammate pairs, which in Live mode come from the running order at the
 * lap instead of the result. Without a cutoff each function hands back what it was given.
 */
import type { PeriodSpan, ProgressDriver, RaceProgress, RaceState, RaceStory, SessionResult } from "../api/types";

/** A car is out at lap N only if it stopped before completing it (a DNS never started); a later retirement is the future. */
const outBy = (d: ProgressDriver, cutoff: number): boolean =>
  d.status === "DNS" || (d.status === "DNF" && d.last_lap < cutoff);

/** The car's place at its last lap up to the cutoff; cars with none go last. */
function placeAt(d: ProgressDriver): number {
  for (let i = d.points.length - 1; i >= 0; i -= 1) {
    const position = d.points[i].position;
    if (position !== null) return position;
  }
  return Infinity;
}

/**
 * Points and stints after lap N dropped (a stint still running ends at N), no final positions, only the cars out by
 * then marked out, and the cars ordered by their place at N: the API's finishing order would give the result away
 * (the charts stress the first five).
 */
export function cutProgress(progress: RaceProgress, cutoff: number | undefined): RaceProgress {
  if (cutoff === undefined) return progress;
  const drivers = progress.drivers.map((d): ProgressDriver => {
    const lastLap = Math.min(d.last_lap, cutoff);
    return {
      ...d,
      final_position: null,
      status: outBy(d, cutoff) ? d.status : null,
      last_lap: lastLap,
      points: d.points.filter((p) => p.lap <= cutoff),
      stints: d.stints.filter((s) => s.lap_start <= cutoff)
        .map((s) => ({ ...s, lap_end: s.lap_end === null ? null : Math.min(s.lap_end, cutoff) })),
    };
  });
  const order = (d: ProgressDriver) => (d.status !== null ? Infinity : placeAt(d));
  drivers.sort((a, b) => order(a) - order(b) || b.last_lap - a.last_lap || a.driver_number - b.driver_number);
  return { ...progress, drivers };
}

/** The race periods begun by lap N; one still running then has no end yet (one without a start lap can't be placed). */
export function cutPeriods(periods: PeriodSpan[], cutoff: number | undefined): PeriodSpan[] {
  if (cutoff === undefined) return periods;
  return periods.filter((p) => p.start_lap !== null && p.start_lap <= cutoff)
    .map((p) => ({ ...p, end_lap: p.end_lap !== null && p.end_lap <= cutoff ? p.end_lap : null }));
}

/** Rows of laps (a car's laps) up to lap N. */
export function cutLaps<T extends { lap_number: number }>(rows: T[], cutoff: number | undefined): T[] {
  return cutoff === undefined ? rows : rows.filter((row) => row.lap_number <= cutoff);
}

const PERIOD_KIND: Record<string, string> = { SC: "safety_car", VSC: "vsc", RED: "red_flag" };

/**
 * The story's moments up to lap N, saying nothing of what comes later: a period still running at N is only "From lap
 * S" (its end is in the future), and the race's fastest lap is left out (it stands only once the race is over).
 */
export function cutStory(story: RaceStory, cutoff: number | undefined, periods: PeriodSpan[]): RaceStory {
  if (cutoff === undefined) return story;
  const moments = story.moments.filter((m) => m.lap <= cutoff && m.kind !== "fastest_lap").map((m) => {
    const open = periods.some((p) => PERIOD_KIND[p.period_type] === m.kind && p.start_lap === m.lap
      && (p.end_lap === null || p.end_lap > cutoff));
    return open ? { ...m, detail: `From lap ${m.lap}` } : m;
  });
  return { ...story, moments };
}

/**
 * The running order at the state's lap as result rows, for the teammate pairs: a running car is "Finished" with its
 * gap to the leader (none while lapped), a retired one "DNF" without a place.
 */
export function resultsAtLap(state: RaceState): SessionResult[] {
  return state.order.map((row) => ({
    position: row.retired ? null : row.position,
    driver_number: row.driver_number,
    acronym: row.acronym,
    full_name: null,
    team_name: row.team_name,
    team_colour: row.team_colour,
    laps: row.laps_completed,
    points: null,
    duration_s: null,
    gap_to_leader_s: row.retired || (row.laps_behind ?? 0) > 0 ? null : row.behind_leader_s,
    gap_to_leader: null,
    status: row.retired ? "DNF" : "Finished",
  }));
}
