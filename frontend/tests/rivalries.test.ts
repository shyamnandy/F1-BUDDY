import { describe, expect, it } from "vitest";

import type { OrderEntry, SessionResult } from "../src/api/types";
import { resultsAtLap } from "../src/state/cut";
import { rivalries } from "../src/utils/rivalries";
import * as fx from "./api-fixtures";

const results = fx.results as unknown as SessionResult[];
const key = (r: { a: number; b: number }) => [r.a, r.b].sort((x, y) => x - y).join("-");

describe("rivalries", () => {
  it("starts with the fight for the win and its gap at the flag", () => {
    const [first] = rivalries(results);
    expect([first.a, first.b]).toEqual([63, 3]);
    expect(first.title).toBe("Russell vs Verstappen");
    expect(first.reason).toBe("Fight for the win · 0.196 s at the flag");
  });

  it("follows with the closest finishing gaps between neighbours", () => {
    const [, second] = rivalries(results);
    expect([second.a, second.b]).toEqual([41, 31]);  // LIN P7 and OCO P8, 0.030 s apart
    expect(second.reason).toBe("0.030 s apart at the flag");
  });

  it("lists each pair once, at most six rows", () => {
    const list = rivalries(results);
    expect(list.length).toBeLessThanOrEqual(6);
    expect(new Set(list.map(key)).size).toBe(list.length);
    expect(rivalries(results, undefined, 2)).toHaveLength(2);
  });

  it("names teammates, and says when one retired", () => {
    const list = rivalries(results, undefined, 30);  // Haas are also neighbours: one row, the teammate wording
    const haas = list.find((r) => key(r) === "31-87")!;
    expect(haas.reason).toBe("Haas teammates · 0.740 s apart");
    const mclaren = list.find((r) => key(r) === "1-81")!;
    expect(mclaren.reason).toContain("retired");
    expect(mclaren.reason).toBe("McLaren teammates · NOR retired");
  });

  it("says teammates' gap when the pair is not already a neighbour pair", () => {
    const list = rivalries(results, undefined, 30);
    const redBull = list.find((r) => key(r) === "3-6")!;
    expect(redBull.reason).toBe("Red Bull teammates · 10.508 s apart");
  });

  it("uses the running order and says 'at lap N' in Live mode", () => {
    const base = fx.raceState30.order as unknown as OrderEntry[];
    const order = base.map((o) => ({ ...o, laps_completed: Math.min(o.laps_completed, 9) }));
    const list = rivalries(resultsAtLap({ ...fx.raceState30, order } as never), order);
    expect(list.length).toBeGreaterThan(0);
    expect(list[0].reason).toContain("at lap 9");
    expect(list.every((r) => !r.reason.includes("at the flag"))).toBe(true);
    expect([list[0].a, list[0].b]).toEqual([63, 81]);
  });
});
