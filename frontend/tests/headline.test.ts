import { describe, expect, it } from "vitest";

import type { Driver, OrderEntry, RaceState } from "../src/api/types";
import { raceHeadline, surname } from "../src/utils/headline";
import * as fx from "./api-fixtures";

const base = fx.raceState30 as unknown as RaceState;
const drivers = fx.drivers as unknown as Driver[];
const at = (over: Partial<RaceState>): RaceState => ({ ...base, ...over });
const row = (over: Partial<OrderEntry>): OrderEntry => ({ ...base.order[0], ...over });
const status = (s: RaceState["track_status"]["status"]) => ({ ...base.track_status, status: s });

describe("surname", () => {
  it("title-cases the uppercase family name", () => {
    expect(surname({ full_name: "Max VERSTAPPEN" } as Driver, "VER")).toBe("Verstappen");
    expect(surname({ full_name: "Andrea Kimi ANTONELLI" } as Driver, "ANT")).toBe("Antonelli");
    expect(surname({ full_name: "Guanyu ZHOU" } as Driver, "ZHO")).toBe("Zhou");
    expect(surname({ full_name: "Some Driver" } as Driver, "SOM")).toBe("Driver");
  });

  it("falls back to the acronym, then a dash", () => {
    expect(surname(undefined, "VER")).toBe("VER");
    expect(surname({ full_name: null } as Driver, "PIA")).toBe("PIA");
    expect(surname(undefined, null)).toBe("—");
  });
});

describe("raceHeadline", () => {
  it("names the leader and the gap to second", () => {
    expect(raceHeadline(base, drivers)).toBe("Russell leads PIA by 11.5 s");
  });

  it("says the two are split when second is within a second", () => {
    const order = [base.order[0], { ...base.order[1], behind_leader_s: 0.42 }];
    expect(raceHeadline(at({ order }), drivers)).toBe("Russell and PIA split by 0.4 s");
  });

  it("waits for data and for the start", () => {
    expect(raceHeadline(undefined, drivers)).toBe("Waiting for the race data");
    expect(raceHeadline(at({ lap: 0 }), drivers)).toBe("Lights out in Baku");
    expect(raceHeadline(at({ order: [] }), drivers)).toBe("Waiting for the first lap");
  });

  it("names the neutralisation", () => {
    expect(raceHeadline(at({ track_status: status("SC") }), drivers)).toBe("Safety Car — Russell leads the field");
    expect(raceHeadline(at({ track_status: status("VSC") }), drivers)).toBe("Virtual Safety Car — Russell leads the field");
    expect(raceHeadline(at({ track_status: status("RED") }), drivers)).toBe("Red flag — Russell leads the field");
  });

  it("calls the winner only at the flag", () => {
    expect(raceHeadline(at({ lap: 51 }), drivers, "Baku")).toBe("Russell wins in Baku");
    expect(raceHeadline(at({ track_status: status("CHEQUERED") }), drivers)).toBe("Russell wins in Baku");
    expect(raceHeadline(at({ lap: 50 }), drivers)).not.toContain("wins");
    expect(raceHeadline(at({ total_laps: 0 }), drivers)).not.toContain("wins");
  });

  it("skips a retired car at the top and handles a lone car or a lapped second", () => {
    const retiredFirst = [row({ position: 1, driver_number: 23, acronym: "ALB", retired: true }), ...base.order.slice(0, 2)];
    expect(raceHeadline(at({ order: retiredFirst }), drivers)).toBe("Russell leads PIA by 11.5 s");
    expect(raceHeadline(at({ order: [base.order[0]] }), drivers)).toBe("Russell leads on lap 30");
    const lapped = [base.order[0], { ...base.order[1], laps_behind: 1 }];
    expect(raceHeadline(at({ order: lapped }), drivers)).toBe("Russell leads on lap 30");
    const noGap = [base.order[0], { ...base.order[1], behind_leader_s: null }];
    expect(raceHeadline(at({ order: noGap }), drivers)).toBe("Russell leads on lap 30");
  });
});
