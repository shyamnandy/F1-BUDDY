import { describe, expect, it } from "vitest";

import { ApiError } from "../src/api/client";
import { shouldRetry } from "../src/api/retry";

describe("shouldRetry", () => {
  it("retries a lost connection or a server error twice", () => {
    for (const error of [new TypeError("Failed to fetch"), new ApiError(500, "internal", "Boom."),
      new ApiError(503, "unavailable", "Waking up.")]) {
      expect([0, 1, 2].map((failures) => shouldRetry(failures, error))).toEqual([true, true, false]);
    }
  });

  it("never retries an answer below 500, which a retry won't change", () => {
    for (const status of [400, 404, 422, 429]) {
      expect(shouldRetry(0, new ApiError(status, "x", "No."))).toBe(false);
    }
  });
});
