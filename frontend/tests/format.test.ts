import { describe, expect, it } from "vitest";

import type { OrderEntry } from "../src/api/types";
import { compass, formatDate, formatGap, formatLapTime, formatRaceTime, formatTemp, placeholderReadings, tyreAge } from "../src/utils/format";

const row = (over: Partial<OrderEntry>): OrderEntry => ({
  position: 2,
  driver_number: 1,
  acronym: "VER",
  team_name: null,
  team_colour: null,
  laps_completed: 50,
  behind_leader_s: 11.548,
  laps_behind: null,
  behind_car_ahead_s: null,
  compound: null,
  tyre_age_laps: null,
  stops: 1,
  retired: false,
  ...over,
});

describe("formatLapTime", () => {
  it.each([[107.37, "1:47.370"], [59.9, "0:59.900"], [null, "—"]])("formats %s as %s", (seconds, text) => {
    expect(formatLapTime(seconds)).toBe(text);
  });
});

describe("formatRaceTime", () => {
  it.each([[3235.441, "53:55"], [3732.054, "1:02:12"], [null, "—"]])("formatRaceTime(%s) is %s", (s, text) => {
    expect(formatRaceTime(s)).toBe(text);
  });
});

describe("formatGap", () => {
  it("writes gaps with named states, never signs", () => {
    expect(formatGap(row({ position: 1, behind_leader_s: null }))).toBe("Leader");
    expect(formatGap(row({ retired: true }))).toBe("OUT");
    expect(formatGap(row({ laps_behind: 1 }))).toBe("+1 LAP");
    expect(formatGap(row({ laps_behind: 2 }))).toBe("+2 LAPS");
    expect(formatGap(row({}))).toBe("+11.548");
    expect(formatGap(row({ behind_leader_s: null }))).toBe("—");
  });
});

describe("compass", () => {
  it.each([[209, "SW"], [0, "N"], [350, "N"], [90, "E"]])("compass(%s) is %s", (deg, text) => {
    expect(compass(deg)).toBe(text);
  });
});

it("formats temperature and dates", () => {
  expect(formatTemp(26.4)).toBe("26.4 °C");
  expect(formatDate("2026-09-26T13:00:00Z")).toBe("26 Sep 2026");
  expect(formatDate(null)).toBe("—");
  expect(formatDate("nope")).toBe("—");
});

describe("tyreAge", () => {
  it("is singular for one lap", () => {
    expect([tyreAge(0), tyreAge(1), tyreAge(7)]).toEqual(["0 laps old", "1 lap old", "7 laps old"]);
  });
});

describe("placeholderReadings", () => {
  it("agrees the noun and the verb with the count", () => {
    expect(placeholderReadings(1)).toEqual({ text: "1 placeholder reading", verb: "is" });
    expect(placeholderReadings(3, "3")).toEqual({ text: "3 placeholder readings", verb: "are" });
  });
});
