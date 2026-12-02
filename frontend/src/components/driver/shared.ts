import type { ClassifiedLap, Driver, PaceRow, StintPace } from "../../api/types";
import { flagLabel, reasonLabel } from "../../utils/labels";

/** What every driver card is about: the car, and its roster entry once the roster has loaded. */
export interface DriverProps {
  car: number;
  driver?: Driver;
}

export const acronymOf = (car: number, driver?: Driver, pace?: PaceRow): string =>
  driver?.name_acronym ?? pace?.acronym ?? String(car);

/** "Laps 1–24" (an open stint reads "From lap 25"). */
export function stintRange(s: Pick<StintPace, "lap_start" | "lap_end">): string {
  if (s.lap_start === null) return "Laps —";
  return s.lap_end === null ? `From lap ${s.lap_start}` : `Laps ${s.lap_start}–${s.lap_end}`;
}

/** Tyre wear in words, never a signed number: "+0.083 s per lap" or "0.041 s per lap quicker". */
export function degradationText(perLap: number | null): string {
  if (perLap === null) return "—";
  return perLap < 0 ? `${Math.abs(perLap).toFixed(3)} s per lap quicker` : `+${perLap.toFixed(3)} s per lap`;
}

/** "Clean", or the reasons (and flags) in words. */
export function statusText(lap: Pick<ClassifiedLap, "clean" | "reasons" | "flags">): string {
  const parts = [...lap.reasons.map(reasonLabel), ...lap.flags.map(flagLabel)];
  return parts.length ? parts.join(" · ") : lap.clean ? "Clean" : "Left out";
}
