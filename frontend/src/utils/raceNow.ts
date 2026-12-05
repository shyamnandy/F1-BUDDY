/**
 * Overview section 01's figures (spec §7.5), from the state at the lap on screen: the gap from first to second, the
 * fastest lap so far, the pit stops made and the cars out. Also places gained since the end of lap 1.
 */
import type { RaceProgress, RaceState } from "../api/types";
import { formatLapTime } from "./format";
import { lapOnePosition } from "./raceNumbers";

export interface RaceNow {
  gap: string;
  fastest: { value: string; who: string } | null;
  stops: number;
  retired: number;
}

export function raceNowStats(state: RaceState): RaceNow {
  const running = [...state.order].sort((a, b) => a.position - b.position).filter((r) => !r.retired);
  const second = running[1];
  const gap = second && (second.laps_behind ?? 0) === 0 && second.behind_leader_s !== null
    ? `${second.behind_leader_s.toFixed(1)} s` : "—";
  const f = state.fastest_lap;
  return {
    gap,
    fastest: f ? { value: formatLapTime(f.time_s), who: `${f.acronym ?? f.driver_number}, lap ${f.lap}` } : null,
    stops: state.order.reduce((sum, r) => sum + r.stops, 0),
    retired: state.order.filter((r) => r.retired).length,
  };
}

/** Places gained (positive) or lost since the end of lap 1; null without the lap-1 place. */
export function placesGained(progress: RaceProgress | undefined, driverNumber: number, position: number): number | null {
  const start = progress ? lapOnePosition(progress, driverNumber) : null;
  return start === null ? null : start - position;
}
