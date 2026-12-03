import { describe, expect, it } from "vitest";

import type { ProgressDriver, RaceProgress, RaceState } from "../src/api/types";
import { cutProgress, cutStory, resultsAtLap } from "../src/state/cut";
import * as fx from "./api-fixtures";

const car = (n: number, acronym: string, extra: Partial<ProgressDriver>): ProgressDriver => ({
  driver_number: n, acronym, team_name: acronym, team_colour: null, final_position: n, status: "Finished",
  last_lap: 51, points: [], stints: [], ...extra,
});

// The API lists cars in finishing order: WIN won, but LED led at lap 9 and OUT retired on lap 30.
const progress: RaceProgress = {
  session_key: 11377, total_laps: 51, provenance: {},
  drivers: [
    car(1, "WIN", {
      points: [{ lap: 1, position: 2, behind_leader_s: 1, laps_behind: 0 }, { lap: 9, position: 2, behind_leader_s: 3, laps_behind: 0 },
        { lap: 40, position: 1, behind_leader_s: 0, laps_behind: 0 }],
      stints: [{ compound: "MEDIUM", lap_start: 1, lap_end: 31, tyre_age_at_start: 0 },
        { compound: "SOFT", lap_start: 32, lap_end: 51, tyre_age_at_start: 0 }],
    }),
    car(2, "LED", { points: [{ lap: 9, position: 1, behind_leader_s: 0, laps_behind: 0 }] }),
    car(3, "OUT", { status: "DNF", final_position: null, last_lap: 30,
      points: [{ lap: 9, position: 3, behind_leader_s: 5, laps_behind: 0 }] }),
    car(4, "DNS", { status: "DNS", final_position: null, last_lap: 0, points: [] }),
    car(5, "EAR", { status: "DNF", final_position: null, last_lap: 7,
      points: [{ lap: 7, position: 4, behind_leader_s: 9, laps_behind: 0 }] }),
  ],
};

describe("cutProgress", () => {
  it("keeps the race as it is without a cutoff", () => {
    expect(cutProgress(progress, undefined)).toBe(progress);
  });

  it("drops every point and stint after the cutoff and ends running stints there", () => {
    const cut = cutProgress(progress, 9);
    const win = cut.drivers.find((d) => d.acronym === "WIN")!;
    expect(win.points.map((p) => p.lap)).toEqual([1, 9]);
    expect(win.stints).toEqual([{ compound: "MEDIUM", lap_start: 1, lap_end: 9, tyre_age_at_start: 0 }]);
    expect(win.last_lap).toBe(9);
    expect(cut.drivers.every((d) => d.points.every((p) => p.lap <= 9))).toBe(true);
  });

  it("hides the result: no final positions, and only cars already out are out", () => {
    const cut = cutProgress(progress, 9);
    expect(cut.drivers.every((d) => d.final_position === null)).toBe(true);
    const status = Object.fromEntries(cut.drivers.map((d) => [d.acronym, d.status]));
    expect(status).toEqual({ LED: null, WIN: null, OUT: null, EAR: "DNF", DNS: "DNS" });
  });

  it("orders the cars by their place at the cutoff, not by the finish", () => {
    const cut = cutProgress(progress, 9);
    expect(cut.drivers.map((d) => d.acronym)).toEqual(["LED", "WIN", "OUT", "EAR", "DNS"]);
  });
});

describe("cutStory", () => {
  it("keeps the moments up to the cutoff", () => {
    expect(cutStory(fx.story, 9, []).moments.map((m) => m.lap)).toEqual([1, 8]);
    expect(cutStory(fx.story, undefined, [])).toBe(fx.story);
  });
});

describe("resultsAtLap", () => {
  it("turns the running order at the lap into results the teammate pairs can read", () => {
    const state = {
      ...fx.raceState30, lap: 9,
      order: [
        { ...fx.raceState30.order[0], position: 8, driver_number: 31, acronym: "OCO", team_name: "Haas F1 Team",
          behind_leader_s: 20.5, laps_completed: 9, retired: false },
        { ...fx.raceState30.order[0], position: 11, driver_number: 87, acronym: "BEA", team_name: "Haas F1 Team",
          behind_leader_s: 25.0, laps_completed: 9, retired: false },
        { ...fx.raceState30.order[3], position: 20, laps_completed: 7, retired: true },
      ],
    } as RaceState;
    const rows = resultsAtLap(state);
    expect(rows.map((r) => [r.acronym, r.position, r.status, r.gap_to_leader_s, r.laps])).toEqual([
      ["OCO", 8, "Finished", 20.5, 9],
      ["BEA", 11, "Finished", 25.0, 9],
      ["ALB", null, "DNF", null, 7],
    ]);
  });
});

describe("cutStory in live mode (review of Part C)", () => {
  const periods = fx.sessionDetail.periods;  // Safety Cars on laps 31-35 and 36-38
  const moments = (lap: number) => cutStory(fx.story, lap, periods).moments;

  it("doesn't say when a Safety Car that is still out will end", () => {
    const sc = moments(32).find((m) => m.kind === "safety_car")!;
    expect(sc.detail).toBe("From lap 31");
  });

  it("keeps the span of a Safety Car that has ended by the cutoff", () => {
    const sc = moments(40).filter((m) => m.kind === "safety_car");
    expect(sc.map((m) => m.detail)).toEqual(["Laps 31–35", "Laps 36–38"]);
  });

  it("leaves out the fastest lap: nobody has finished the race to say it stands", () => {
    expect(moments(50).some((m) => m.kind === "fastest_lap")).toBe(false);
  });
});
