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
