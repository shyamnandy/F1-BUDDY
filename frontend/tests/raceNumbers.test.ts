import { describe, expect, it } from "vitest";

import type { Pace, RaceProgress, SessionResult } from "../src/api/types";
import { headToHead, raceNumbers } from "../src/utils/raceNumbers";
import * as fx from "./api-fixtures";

const results = fx.results as unknown as SessionResult[];
const progress = fx.raceProgress as unknown as RaceProgress;
const pace = {
  ...fx.pace,
  drivers: [
    { ...fx.pace.drivers[1], best_clean_s: 104.916, median_clean_s: 105.8, std_s: 0.3 },  // 63 RUS
    { ...fx.pace.drivers[0], best_clean_s: 105.112, median_clean_s: 105.8, std_s: 0.41 },  // 3 VER
  ],
} as Pace;
const data = { results, pace, progress };
const row = (rows: ReturnType<typeof raceNumbers>, label: string) => rows.find((r) => r.label === label)!;

describe("raceNumbers", () => {
  it("puts the finish first: the better place wins and lower is better", () => {
    const rows = raceNumbers(63, 3, data);
    expect(rows[0]).toMatchObject({ label: "Finish", display: ["P1", "P2"], better: "a", lowerIsBetter: true });
  });

  it("formats the best clean lap as a lap time and picks the quicker car", () => {
    const best = row(raceNumbers(63, 3, data), "Best clean lap");
    expect(best.display).toEqual(["1:44.916", "1:45.112"]);
    expect(best.better).toBe("a");
    expect(best.lowerIsBetter).toBe(true);
  });

  it("calls equal values a tie", () => {
    expect(row(raceNumbers(63, 3, data), "Median clean lap").better).toBe("tie");
  });

  it("counts places gained since lap 1 and the laps led", () => {
    const rows = raceNumbers(63, 3, data);
    expect(row(rows, "Places gained").display).toEqual(["0", "+5"]);
    expect(row(rows, "Places gained").better).toBe("b");
    expect(row(rows, "Laps led").a).toBeGreaterThan(0);
    expect(row(rows, "Laps led").b).toBe(0);
    expect(row(rows, "Points").display).toEqual(["25", "18"]);
  });

  it("counts pit stops as stints minus one without calling either better", () => {
    const stops = row(raceNumbers(63, 3, data), "Pit stops");
    expect(stops.a).toBe(1);
    expect(stops.b).toBe(1);
    expect(stops.better).toBeNull();
  });

  it("shows DNF with no value for a retired car, and the other car as better", () => {
    const finish = raceNumbers(63, 23, data)[0];
    expect(finish.display).toEqual(["P1", "DNF"]);
    expect(finish.b).toBeNull();
    expect(finish.better).toBe("a");
  });

  it("leaves out a row neither car has, but still says both retired", () => {
    const rows = raceNumbers(23, 18, { results, progress });  // two cars that retired, no pace data
    expect(rows[0]).toMatchObject({ label: "Finish", display: ["DNF", "DNF"], better: null });
    expect(rows.find((r) => r.label === "Best clean lap")).toBeUndefined();
  });

  it("in Live mode reads the places at lap N and drops the points", () => {
    const rows = raceNumbers(63, 3, { ...data, cutoff: 30 });
    expect(rows[0]).toMatchObject({ label: "Position at lap 30", display: ["P1", "P3"], better: "a" });
    expect(rows.find((r) => r.label === "Points")).toBeUndefined();
    expect(row(rows, "Places gained").display).toEqual(["0", "+4"]);
  });

  it("in Live mode shows Out for a car that stopped before lap N", () => {
    const finish = raceNumbers(63, 23, { ...data, cutoff: 40 })[0];
    expect(finish.display).toEqual(["P1", "Out"]);
    expect(finish.b).toBeNull();
  });

  it("describes the head-to-head with the places gained at the start, and a retirement", () => {
    const ahead = headToHead(3, 6, ["Verstappen", "Hadjar"], data)!;
    expect(ahead.headline).toBe("Verstappen finished ahead");
    expect(ahead.score).toBe("P2 – P3");
    expect(ahead.sentence).toBe("Verstappen finished 10.508 s ahead of Hadjar after starting 2 places behind.");
    const retired = headToHead(63, 23, ["Russell", "Albon"], data)!;
    expect(retired.headline).toBe("Russell finished ahead");
    expect(retired.score).toBe("P1 – DNF");
    expect(retired.sentence).toBe("Albon retired on lap 29.");
  });
});
