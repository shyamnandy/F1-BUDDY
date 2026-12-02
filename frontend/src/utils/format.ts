import type { OrderEntry } from "../api/types";

/** Lap time as m:ss.sss (spec §13), e.g. 107.37 -> "1:47.370". */
export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "—";
  const ms = Math.round(seconds * 1000);
  const minutes = Math.floor(ms / 60000);
  const rest = ((ms % 60000) / 1000).toFixed(3).padStart(6, "0");
  return `${minutes}:${rest}`;
}

export const formatCount = (n: number): string => n.toLocaleString("en-US");

/** "#RRGGBB" from OpenF1's team_colour ("4781D7"), with a neutral fallback. */
export const teamColour = (hex: string | null | undefined): string => (hex ? `#${hex}` : "#a1a1aa");

/** Race time as m:ss, or h:mm:ss from one hour, e.g. 3732.054 -> "1:02:12". */
export function formatRaceTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "—";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** A tyre's age in words: "1 lap old", "7 laps old". */
export const tyreAge = (laps: number): string => `${laps} ${laps === 1 ? "lap" : "laps"} old`;

/** "1 placeholder reading is" / "3 placeholder readings are": a count with the right noun and verb. */
export const placeholderReadings = (n: number, formatted: string = String(n)): { text: string; verb: string } =>
  n === 1 ? { text: `${formatted} placeholder reading`, verb: "is" } : { text: `${formatted} placeholder readings`, verb: "are" };

/** Gap to the leader as a named state, never a signed number. */
export function formatGap(row: Pick<OrderEntry, "position" | "retired" | "laps_behind" | "behind_leader_s">): string {
  if (row.retired) return "OUT";
  if (row.position === 1) return "Leader";
  if (row.laps_behind !== null && row.laps_behind > 0) {
    return `+${row.laps_behind} ${row.laps_behind === 1 ? "LAP" : "LAPS"}`;
  }
  if (row.behind_leader_s === null) return "—";
  return `+${row.behind_leader_s.toFixed(3)}`;
}

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Wind direction in degrees as an 8-point compass label. */
export const compass = (deg: number): string => POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

export const formatTemp = (celsius: number): string => `${celsius.toFixed(1)} °C`;

// Fixed names: newer ICU writes en-GB September as "Sept", which would differ between runtimes.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "26 Sep 2026" (en-GB style, UTC), or "—" for missing or invalid input. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
