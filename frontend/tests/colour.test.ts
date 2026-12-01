import { describe, expect, it } from "vitest";

import { CARD_SURFACE, contrast, readableOn } from "../src/utils/colour";

describe("contrast", () => {
  it("measures the WCAG ratio either way round", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrast("#4781D7", "#FFFFFF")).toBeCloseTo(contrast("#FFFFFF", "#4781D7"), 10);
  });
});

describe("readableOn", () => {
  const white = CARD_SURFACE.light;
  const dark = CARD_SURFACE.dark;

  it("darkens Mercedes teal until it holds 3:1 on the light card", () => {
    expect(contrast("#00D7B6", white)).toBeLessThan(3);  // 1.84:1 as OpenF1 gives it
    const line = readableOn("#00D7B6", white);
    expect(contrast(line, white)).toBeGreaterThanOrEqual(3);
    expect(contrast(line, white)).toBeLessThan(3.5);  // small steps: no darker than it needs to be
  });

  it("darkens McLaren papaya until it holds 3:1 on the light card", () => {
    expect(contrast("#F47600", white)).toBeLessThan(3);  // 2.82:1
    expect(contrast(readableOn("#F47600", white), white)).toBeGreaterThanOrEqual(3);
  });

  it("leaves a team colour that already reads unchanged", () => {
    expect(readableOn("#4781D7", white)).toBe("#4781D7");  // Red Bull, 3.9:1
    expect(readableOn("#00D7B6", dark)).toBe("#00D7B6");   // Mercedes on the dark card
  });

  it("lightens a dark team colour on the dark card", () => {
    // AlphaTauri's navy (#2B4562) is about 1.8:1 on the dark card.
    expect(contrast("#2B4562", dark)).toBeLessThan(3);
    const line = readableOn("#2B4562", dark);
    expect(contrast(line, dark)).toBeGreaterThanOrEqual(3);
    expect(contrast(line, "#FFFFFF")).toBeLessThan(contrast("#2B4562", "#FFFFFF"));  // it got lighter
  });

  it("takes a higher minimum and colours without the hash", () => {
    expect(contrast(readableOn("4781D7", white, 4.5), white)).toBeGreaterThanOrEqual(4.5);
  });
});
