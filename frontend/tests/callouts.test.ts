import { describe, expect, it } from "vitest";

import { chartCallouts } from "../src/utils/callouts";

const sc = (start_lap: number | null, end_lap: number | null, period_type = "SC") => ({ period_type, start_lap, end_lap });

describe("chartCallouts", () => {
  it("puts the current lap first, then the latest periods that have started", () => {
    expect(chartCallouts([sc(12, 15), sc(20, 22, "VSC")], 30, 51)).toEqual([
      { kind: "now", lap: 30, label: "Lap 30" },
      { kind: "VSC", lap: 20, label: "Virtual Safety Car · L20–22" },
      { kind: "SC", lap: 12, label: "Safety Car · L12–15" },
    ]);
  });

  it("never shows a period that starts after the lap on screen, or one without a start", () => {
    expect(chartCallouts([sc(40, 42), sc(null, 5)], 30, 51)).toEqual([{ kind: "now", lap: 30, label: "Lap 30" }]);
  });

  it("says 'from' for a period still running at the lap on screen", () => {
    expect(chartCallouts([sc(12, 40)], 30, 51)[1].label).toBe("Safety Car · from L12");
    expect(chartCallouts([sc(12, null)], 30, 51)[1].label).toBe("Safety Car · from L12");
  });

  it("names a red flag by its start and keeps at most three", () => {
    const many = [sc(2, 3), sc(5, 6), sc(8, 9), sc(11, 12, "RED")];
    const out = chartCallouts(many, 30, 51);
    expect(out).toHaveLength(3);
    expect(out[1]).toEqual({ kind: "RED", lap: 11, label: "Red flag · L11" });
  });

  it("has no 'now' without a lap, and uses the whole race then", () => {
    expect(chartCallouts([sc(40, 42)], undefined, 51)).toEqual([{ kind: "SC", lap: 40, label: "Safety Car · L40–42" }]);
  });
});
