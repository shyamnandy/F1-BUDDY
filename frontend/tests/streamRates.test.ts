import { describe, expect, it } from "vitest";

import { pushSample, ratePerSecond, type RateSample } from "../src/utils/streamRates";

describe("stream rates", () => {
  it("divides the change between two polls by the time between them", () => {
    let samples: RateSample[] = [];
    samples = pushSample(samples, 1000, 0);
    expect(ratePerSecond(samples)).toBeNull();  // one poll: no rate yet
    samples = pushSample(samples, 1600, 5000);
    expect(ratePerSecond(samples)).toBe(120);
  });

  it("starts again when the counter goes down (a new replay), never giving a negative rate", () => {
    let samples = pushSample(pushSample([], 1000, 0), 1600, 5000);
    samples = pushSample(samples, 200, 10_000);
    expect(samples).toEqual([{ atMs: 10_000, processed: 200 }]);
    expect(ratePerSecond(samples)).toBeNull();
  });

  it("keeps the last twelve samples", () => {
    let samples: RateSample[] = [];
    for (let i = 0; i < 13; i += 1) samples = pushSample(samples, i * 10, i * 5000);
    expect(samples).toHaveLength(12);
    expect(samples[0]).toEqual({ atMs: 5000, processed: 10 });
  });

  it("ignores a missing counter and a poll with no time between", () => {
    const one = pushSample([], 1000, 0);
    expect(pushSample(one, null, 5000)).toEqual(one);
    expect(ratePerSecond([{ atMs: 0, processed: 1 }, { atMs: 0, processed: 9 }])).toBeNull();
  });
});
