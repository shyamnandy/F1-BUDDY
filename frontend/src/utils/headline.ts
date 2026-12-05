/**
 * The hero band's one-sentence read of the race (spec §7.4), from the state at the lap on screen only: in Live mode
 * that is the cut, so it can never name a winner before the flag.
 */
import type { Driver, RaceState } from "../api/types";

const title = (word: string) => word.charAt(0) + word.slice(1).toLowerCase();

/** "Max VERSTAPPEN" → "Verstappen": OpenF1 writes the family name in capitals. Else the last word, else the acronym. */
export function surname(driver: Driver | undefined, acronym: string | null | undefined): string {
  const words = driver?.full_name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return acronym || "—";
  const caps: string[] = [];
  for (let i = words.length - 1; i >= 0 && /^[A-ZÀ-Þ'-]{2,}$/.test(words[i]); i--) caps.unshift(words[i]);
  return caps.length ? caps.map(title).join(" ") : words[words.length - 1];
}

const NEUTRAL: Partial<Record<RaceState["track_status"]["status"], string>> = {
  SC: "Safety Car", VSC: "Virtual Safety Car", RED: "Red flag",
};

export function raceHeadline(state: RaceState | undefined, drivers: Driver[] | undefined, place = "Baku"): string {
  if (!state) return "Waiting for the race data";
  if (state.lap === 0) return `Lights out in ${place}`;
  const running = [...state.order].sort((a, b) => a.position - b.position).filter((r) => !r.retired);
  const [first, second] = running;
  if (!first) return "Waiting for the first lap";
  const name = (r: typeof first) => surname(drivers?.find((d) => d.driver_number === r.driver_number), r.acronym);
  const leader = name(first);

  if (state.track_status.status === "CHEQUERED" || (state.total_laps > 0 && state.lap >= state.total_laps)) {
    return `${leader} wins in ${place}`;
  }
  const neutral = NEUTRAL[state.track_status.status];
  if (neutral) return `${neutral} — ${leader} leads the field`;
  if (!second || (second.laps_behind ?? 0) > 0 || second.behind_leader_s === null) {
    return `${leader} leads on lap ${state.lap}`;
  }
  const gap = second.behind_leader_s.toFixed(1);
  return second.behind_leader_s < 1
    ? `${leader} and ${name(second)} split by ${gap} s`
    : `${leader} leads ${name(second)} by ${gap} s`;
}
