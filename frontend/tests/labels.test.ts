import { describe, expect, it } from "vitest";

import {
  ANOMALY_TYPES, anomalyTypeLabel, flagLabel, formatAnomalyValue, reasonLabel,
} from "../src/utils/labels";

describe("labels", () => {
  it("names the reasons a lap was left out", () => {
    expect(reasonLabel("lap_1")).toBe("Lap 1");
    expect(reasonLabel("pit_out_lap")).toBe("Pit out-lap");
    expect(reasonLabel("in_lap")).toBe("Pit in-lap");
    expect(reasonLabel("race_period:SC")).toBe("Safety Car");
    expect(reasonLabel("race_period:VSC")).toBe("Virtual Safety Car");
    expect(reasonLabel("race_period:RED")).toBe("Red flag");
    expect(reasonLabel("no_lap_time")).toBe("No lap time");
    expect(reasonLabel("telemetry_incomplete")).toBe("Telemetry incomplete");
    expect(reasonLabel("something_new")).toBe("something_new");
  });

  it("names the flags", () => {
    expect(flagLabel("slower_than_107pct")).toBe("Slower than 107%");
    expect(flagLabel("other")).toBe("other");
  });

  it("lists the anomaly types in order, with their units", () => {
    expect(ANOMALY_TYPES.map((t) => t.id)).toEqual([
      "lap_time_outlier", "speed_deficit", "braking_onset_shift", "rpm_per_gear", "throttle_irregularity",
    ]);
    expect(ANOMALY_TYPES.map((t) => t.unit)).toEqual(["s", "km/h", "m", "rpm", "lifts"]);
    expect(anomalyTypeLabel("braking_onset_shift")).toBe("Braking point shift");
    expect(anomalyTypeLabel("unknown_type")).toBe("unknown_type");
  });

  it("formats an anomaly value in its unit", () => {
    expect(formatAnomalyValue("rpm_per_gear", 11843.4)).toBe("11,843 rpm");
    expect(formatAnomalyValue("lap_time_outlier", 94.12345)).toBe("94.123 s");
    expect(formatAnomalyValue("speed_deficit", 12.34)).toBe("12.3 km/h");
    expect(formatAnomalyValue("braking_onset_shift", -8.26)).toBe("-8.3 m");
    expect(formatAnomalyValue("throttle_irregularity", 3.2)).toBe("3 lifts");
    expect(formatAnomalyValue("throttle_irregularity", 1)).toBe("1 lift");
    expect(formatAnomalyValue("throttle_irregularity", 2)).toBe("2 lifts");
    expect(formatAnomalyValue("speed_deficit", null)).toBe("—");
  });
});
