/**
 * The race clock's text (spec §7.3): "MM:SS", minutes padded to two digits and allowed past 99 ("123:45"), seconds
 * 00–59. No race time yet (before the start, no run, a bad value) reads "00:00", never "NaN:NaN".
 */
export function formatClock(seconds: number | null | undefined): string {
  const whole = seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0
    ? 0
    : Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return `${String(minutes).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}
