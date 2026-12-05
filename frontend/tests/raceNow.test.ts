import { describe, expect, it } from "vitest";

import type { RaceProgress, RaceState } from "../src/api/types";
import { placesGained, raceNowStats } from "../src/utils/raceNow";
import * as fx from "./api-fixtures";

const state = fx.raceState30 as unknown as RaceState;

describe("raceNowStats", () => {
  it("reads the gap to second, the fastest lap, the stops and the cars out", () => {
    const now = raceNowStats(state);
    expect(now.gap).toBe("11.5 s");
    expect(now.fastest?.who).toBe("RUS, lap 30");
    expect(now.stops).toBe(state.order.reduce((s, r) => s + r.stops, 0));
    expect(now.retired).toBe(1);
  });

  it("shows a dash when second has no gap", () => {
    const order = [state.order[0], { ...state.order[1], behind_leader_s: null }];
    expect(raceNowStats({ ...state, order }).gap).toBe("—");
  });
});

describe("placesGained", () => {
  const progress = { session_key: 1, total_laps: 51, provenance: {},
    drivers: [{ driver_number: 3, points: [{ lap: 1, position: 8 }] }] } as unknown as RaceProgress;

  it("counts from the end of lap 1", () => {
    expect(placesGained(progress, 3, 3)).toBe(5);
    expect(placesGained(progress, 3, 10)).toBe(-2);
  });

  it("is null without progress or a lap-1 place", () => {
    expect(placesGained(undefined, 3, 3)).toBeNull();
    expect(placesGained(progress, 99, 3)).toBeNull();
  });
});
