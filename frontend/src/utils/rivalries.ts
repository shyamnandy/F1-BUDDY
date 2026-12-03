/**
 * "Rivalries in this race" for the Compare page (spec §7.6): pairs of cars worth comparing, from the race's own
 * data. In order: the fight for the win, the closest gaps between neighbours, then the team-mate pairs. Each pair
 * appears once. In Live mode (a running `order`) places and gaps are those at the lap on screen.
 */
import type { OrderEntry, SessionResult } from "../api/types";
import { pairTeammates } from "../components/overview/TeammateBattlesCard";
import { splitName } from "../components/race/DriverCardSelect";

export interface Rivalry {
  a: number;
  b: number;
  title: string;
  reason: string;
}

interface Car {
  n: number;
  name: string;
  /** Seconds behind the car ahead (a lapped or stopped car has none). */
  gapAhead: number | null;
}

const gap = (s: number): string => `${s.toFixed(3)} s`;
const key = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
const surname = (r: Pick<SessionResult, "full_name" | "acronym" | "driver_number">): string =>
  splitName(r.full_name).last || r.acronym || String(r.driver_number);
/** "Haas F1 Team" → "Haas", "Red Bull Racing" → "Red Bull". */
const shortTeam = (team: string): string => team.replace(/\s+(F1 Team|Racing)$/, "");

/** The finishing order as cars in place order, each with its gap to the car ahead. */
function finishers(results: SessionResult[]): Car[] {
  const rows = results.filter((r) => r.position !== null && r.status === "Finished")
    .sort((a, b) => a.position! - b.position!);
  return rows.map((r, i) => {
    const ahead = rows[i - 1];
    const known = ahead && r.gap_to_leader_s !== null && ahead.gap_to_leader_s !== null;
    return { n: r.driver_number, name: surname(r), gapAhead: known ? r.gap_to_leader_s! - ahead.gap_to_leader_s! : null };
  });
}

/** The running order at the lap on screen: running cars only, a lapped car has no gap to the car ahead. */
function runners(order: OrderEntry[], names: Map<number, string>): Car[] {
  return order.filter((o) => !o.retired).sort((a, b) => a.position - b.position).map((o) => ({
    n: o.driver_number,
    name: names.get(o.driver_number) ?? o.acronym ?? String(o.driver_number),
    gapAhead: (o.laps_behind ?? 0) > 0 ? null : o.behind_car_ahead_s,
  }));
}

export function rivalries(results: SessionResult[], order?: OrderEntry[], max = 6): Rivalry[] {
  const live = order !== undefined;
  const lap = live ? Math.max(0, ...order.map((o) => o.laps_completed)) : 0;
  const when = live ? `at lap ${lap}` : "at the flag";
  const names = new Map(results.map((r) => [r.driver_number, surname(r)]));
  const cars = live ? runners(order, names) : finishers(results);
  const title = (a: Car, b: Car) => `${a.name} vs ${b.name}`;

  const teams = new Map<string, string>();  // pair key → team, for the team-mate wording
  const mates = pairTeammates(results, live);
  for (const p of mates) teams.set(key(p.cars[0].driver_number, p.cars[1].driver_number), shortTeam(p.team));

  const win: Rivalry[] = [];
  if (cars.length >= 2) {
    const [a, b] = cars;
    win.push({
      a: a.n, b: b.n, title: title(a, b),
      reason: b.gapAhead === null ? `Fight for the ${live ? "lead" : "win"}`
        : `Fight for the ${live ? "lead" : "win"} · ${gap(b.gapAhead)} ${when}`,
    });
  }

  const close: Rivalry[] = cars.slice(1).flatMap((b, i) => {
    const a = cars[i];
    if (i === 0 || b.gapAhead === null) return [];  // the first pair is the fight for the win
    const team = teams.get(key(a.n, b.n));
    return [{
      a: a.n, b: b.n, title: title(a, b), rank: b.gapAhead,
      reason: team ? `${team} teammates · ${gap(b.gapAhead)} apart${live ? ` ${when}` : ""}`
        : `${gap(b.gapAhead)} apart ${when}`,
    }];
  }).sort((x, y) => x.rank - y.rank).map((r) => ({ a: r.a, b: r.b, title: r.title, reason: r.reason }));

  const byNumber = new Map(cars.map((c) => [c.n, c]));
  const team: Rivalry[] = mates.map((p) => {
    const [a, b] = p.cars;
    const chip = live && /s apart$/.test(p.chip) ? `${p.chip} ${when}` : p.chip;
    return {
      a: a.driver_number, b: b.driver_number,
      title: `${byNumber.get(a.driver_number)?.name ?? surname(a)} vs ${byNumber.get(b.driver_number)?.name ?? surname(b)}`,
      reason: `${shortTeam(p.team)} teammates · ${chip}`,
    };
  });

  const seen = new Set<string>();
  const out: Rivalry[] = [];
  for (const r of [...win, ...close.slice(0, 3), ...team, ...close.slice(3)]) {
    if (seen.has(key(r.a, r.b))) continue;
    seen.add(key(r.a, r.b));
    out.push(r);
  }
  return out.slice(0, max);
}
