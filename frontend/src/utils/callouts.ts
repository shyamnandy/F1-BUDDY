/**
 * The chips pinned onto a lap chart (spec §7.6): the lap on screen, then the latest neutralisations that had begun by
 * then, newest first, at most three. Only what the data already holds; never a period that starts after the lap.
 */
import type { PeriodSpan } from "../api/types";

export interface Callout {
  lap: number;
  label: string;
  kind: "now" | "SC" | "VSC" | "RED";
}

const NAMES: Record<string, string> = { SC: "Safety Car", VSC: "Virtual Safety Car", RED: "Red flag" };
const MAX = 3;

export function chartCallouts(periods: PeriodSpan[], lap: number | undefined, totalLaps: number): Callout[] {
  const upTo = lap ?? totalLaps;
  const out: Callout[] = lap !== undefined && lap > 0 ? [{ kind: "now", lap, label: `Lap ${lap}` }] : [];
  const started = periods
    .filter((p) => p.start_lap !== null && p.start_lap <= upTo && p.period_type in NAMES)
    .sort((a, b) => b.start_lap! - a.start_lap!);
  for (const p of started) {
    if (out.length >= MAX) break;
    const start = p.start_lap!;
    const name = NAMES[p.period_type];
    let label: string;
    if (p.period_type === "RED") label = `${name} · L${start}`;
    else if (p.end_lap === null || p.end_lap > upTo) label = `${name} · from L${start}`;
    else label = `${name} · L${start}–${p.end_lap}`;
    out.push({ kind: p.period_type as Callout["kind"], lap: start, label });
  }
  return out;
}
