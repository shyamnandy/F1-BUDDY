/**
 * "This race in numbers" (spec §7.6): the metrics two cars can be set against, from data the dashboard already has:
 * the official result, the pace table and the race progress. A row only appears when at least one car has the value;
 * a missing one shows "—". With a `cutoff` (Live mode) every figure is the race up to that lap and the result-only
 * rows (points) are left out.
 */
import type { OrderEntry, Pace, ProgressDriver, RaceProgress, SessionResult } from "../api/types";
import { cutProgress } from "../state/cut";
import { formatLapTime } from "./format";

export interface MetricRow {
  label: string;
  a: number | null;
  b: number | null;
  /** What each side's value reads as. */
  display: [string, string];
  /** Which side is ahead on this metric; null where neither is better (a choice, not a result) or one value is missing. */
  better: "a" | "b" | "tie" | null;
  lowerIsBetter: boolean;
}

interface Data {
  results?: SessionResult[];
  pace?: Pace;
  progress?: RaceProgress;
  cutoff?: number;
}

/** The car's place at its last lap up to the cutoff, or null once it has stopped (or never had one). */
function placeAt(d: ProgressDriver | undefined, cutoff: number | undefined): number | null {
  if (!d || d.status === "DNF" || d.status === "DNS" || d.status === "DSQ") return null;
  const last = [...d.points].reverse().find((p) => p.position !== null && (cutoff === undefined || p.lap <= cutoff));
  return last?.position ?? null;
}

const lapOne = (d: ProgressDriver | undefined): number | null =>
  d?.points.find((p) => p.lap === 1)?.position ?? null;

/** Where a car ran at the end of lap 1: the "start" places gained count from (the API has no starting grid). */
export const lapOnePosition = (progress: RaceProgress, driverNumber: number): number | null =>
  lapOne(progress.drivers.find((d) => d.driver_number === driverNumber));

function build(label: string, a: number | null, b: number | null, show: (n: number) => string,
  lowerIsBetter: boolean, comparable = true, missing = "—"): MetricRow | undefined {
  if (a === null && b === null) return undefined;
  let better: MetricRow["better"] = null;
  if (a !== null && b !== null && comparable) {
    better = a === b ? "tie" : (a < b) === lowerIsBetter ? "a" : "b";
  }
  return {
    label, a, b, lowerIsBetter, better,
    display: [a === null ? missing : show(a), b === null ? missing : show(b)],
  };
}

const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export function raceNumbers(a: number, b: number, data: Data): MetricRow[] {
  const { cutoff } = data;
  const progress = data.progress && cutProgress(data.progress, cutoff);
  const of = (n: number) => progress?.drivers.find((d) => d.driver_number === n);
  const result = (n: number) => data.results?.find((r) => r.driver_number === n);
  const paceOf = (n: number) => data.pace?.drivers.find((d) => d.driver_number === n);
  const pair = <T,>(f: (n: number) => T): [T, T] => [f(a), f(b)];

  // Where each car stands: the official place (a classified finisher), or the running order at the lap on screen.
  const place = (n: number): number | null => {
    if (cutoff !== undefined) return placeAt(of(n), cutoff);
    const r = result(n);
    if (r) return r.position !== null && r.status === "Finished" ? r.position : null;
    return of(n)?.final_position ?? null;
  };
  const [placeA, placeB] = pair(place);
  const out = (n: number): string => {
    const status = cutoff !== undefined ? of(n)?.status : result(n)?.status ?? of(n)?.status;
    if (cutoff !== undefined) return status ? "Out" : "—";
    return status && status !== "Finished" ? status : "—";
  };
  const known = (n: number) => result(n) !== undefined || of(n) !== undefined;

  const rows: (MetricRow | undefined)[] = [];
  const finish = build(cutoff === undefined ? "Finish" : `Position at lap ${cutoff}`, placeA, placeB,
    (n) => `P${n}`, true);
  if (finish) {
    if (placeA === null && known(a)) finish.display[0] = out(a);
    if (placeB === null && known(b)) finish.display[1] = out(b);
    if (finish.better === null && (placeA === null) !== (placeB === null)) finish.better = placeA === null ? "b" : "a";
  }
  rows.push(finish ?? (known(a) || known(b)
    // Neither car has a place (both stopped): still say so, rather than leave the row out.
    ? { label: cutoff === undefined ? "Finish" : `Position at lap ${cutoff}`, a: null, b: null, lowerIsBetter: true,
      better: null, display: [out(a), out(b)] as [string, string] }
    : undefined));

  const gained = (n: number, p: number | null): number | null => {
    const start = lapOne(of(n));
    return start === null || p === null ? null : start - p;
  };
  rows.push(build("Places gained", gained(a, placeA), gained(b, placeB), signed, false));

  if (cutoff === undefined) {
    const points = (n: number) => (result(n)?.points ?? null);
    rows.push(build("Points", points(a), points(b), (n) => String(n), false));
  }

  const [paceA, paceB] = pair(paceOf);
  rows.push(build("Best clean lap", paceA?.best_clean_s ?? null, paceB?.best_clean_s ?? null, formatLapTime, true));
  rows.push(build("Median clean lap", paceA?.median_clean_s ?? null, paceB?.median_clean_s ?? null, formatLapTime, true));
  rows.push(build("Consistency (std, s)", paceA?.std_s ?? null, paceB?.std_s ?? null, (n) => `${n.toFixed(3)} s`, true));

  const stops = (n: number): number | null => {
    const stints = of(n)?.stints.length ?? paceOf(n)?.stints.length;
    return stints === undefined || stints === 0 ? null : stints - 1;
  };
  rows.push(build("Pit stops", stops(a), stops(b), String, true, false));

  const led = (n: number): number | null => {
    const d = of(n);
    return d ? d.points.filter((p) => p.position === 1).length : null;
  };
  rows.push(build("Laps led", led(a), led(b), String, false));

  return rows.filter((r): r is MetricRow => r !== undefined);
}

export interface HeadToHead {
  /** "Russell finished ahead" / "Russell is ahead" / "Neither finished". */
  headline: string;
  /** The two places in the cards' order, e.g. "P1 – P2" ("DNF" for a car that stopped). */
  score: string;
  sentence: string;
}

interface HeadData extends Data {
  /** The running order at the lap on screen (Live mode), for the gap in seconds. */
  order?: OrderEntry[];
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Who is ahead of whom, from the places in `raceNumbers`' first row, and by how much. */
export function headToHead(a: number, b: number, names: [string, string], data: HeadData): HeadToHead | undefined {
  const [first] = raceNumbers(a, b, data);
  if (!first || !/^(Finish|Position)/.test(first.label)) return undefined;
  const live = data.cutoff !== undefined;
  const progress = data.progress && cutProgress(data.progress, data.cutoff);
  const drivers = [a, b];
  const place = [first.a, first.b];
  const score = first.display.join(" – ");
  const retiredOn = (i: number): string => {
    const n = drivers[i];
    const lap = progress?.drivers.find((d) => d.driver_number === n)?.last_lap
      ?? data.results?.find((r) => r.driver_number === n)?.laps;
    return lap ? `${names[i]} retired on lap ${lap}.` : `${names[i]} retired.`;
  };
  if (place[0] === null && place[1] === null) {
    return { headline: live ? "Neither is running" : "Neither finished", score,
      sentence: `${retiredOn(0)} ${retiredOn(1)}` };
  }
  const win = place[1] === null || (place[0] !== null && place[0] < place[1]) ? 0 : 1;
  const lose = 1 - win;
  const headline = `${names[win]} ${live ? "is" : "finished"} ahead`;
  if (place[lose] === null) return { headline, score, sentence: retiredOn(lose) };

  // The gap: seconds when both are on the lead lap, else whole laps.
  const row = (n: number) => data.order?.find((o) => o.driver_number === n);
  let by: string | undefined;
  if (live) {
    const [w, l] = [row(drivers[win]), row(drivers[lose])];
    if (w && l) {
      const lapsApart = (l.laps_behind ?? 0) - (w.laps_behind ?? 0);
      if (lapsApart > 0) by = plural(lapsApart, "lap");
      else if (w.behind_leader_s !== null && l.behind_leader_s !== null) {
        by = `${(l.behind_leader_s - w.behind_leader_s).toFixed(3)} s`;
      }
    }
  } else {
    const [w, l] = [data.results?.find((r) => r.driver_number === drivers[win]),
      data.results?.find((r) => r.driver_number === drivers[lose])];
    if (w && l) {
      if (w.gap_to_leader_s !== null && l.gap_to_leader_s !== null) by = `${(l.gap_to_leader_s - w.gap_to_leader_s).toFixed(3)} s`;
      else if (w.laps !== null && l.laps !== null && w.laps > l.laps) by = plural(w.laps - l.laps, "lap");
    }
  }
  const started = (i: number) => progress?.drivers.find((d) => d.driver_number === drivers[i])?.points
    .find((p) => p.lap === 1)?.position ?? null;
  const [sw, sl] = [started(win), started(lose)];
  const behind = !live && sw !== null && sl !== null && sw > sl ? ` after starting ${plural(sw - sl, "place")} behind` : "";
  const verb = live ? "is" : "finished";
  const sentence = `${names[win]} ${verb} ${by ? `${by} ` : ""}ahead of ${names[lose]}`
    + `${live ? ` at lap ${data.cutoff}` : ""}${behind}.`;
  return { headline, score, sentence };
}
