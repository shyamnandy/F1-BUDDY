import { describe, expect, it } from "vitest";

import { onsetDelta, pickupDelta, speedDelta, timeDelta } from "../src/utils/direction";

describe("direction wording", () => {
  it("names who was faster, never a sign", () => {
    expect(timeDelta(0.412, "VER", "LEC")).toBe("LEC 0.412 s faster");
    expect(timeDelta(-0.2, "VER", "LEC")).toBe("VER 0.200 s faster");
    expect(timeDelta(0, "VER", "LEC")).toBe("Level");
    expect(timeDelta(null, "VER", "LEC")).toBe("—");
  });

  it("names who brakes later", () => {
    expect(onsetDelta(12.3, "VER", "LEC")).toBe("VER brakes 12 m later");
    expect(onsetDelta(-30.4, "VER", "LEC")).toBe("LEC brakes 30 m later");
    expect(onsetDelta(0.4, "VER", "LEC")).toBe("Same point");
    expect(onsetDelta(null, "VER", "LEC")).toBe("—");
  });

  it("names who was faster through a corner or trap", () => {
    expect(speedDelta(4.6, "VER", "LEC")).toBe("VER +4.6 km/h");
    expect(speedDelta(-2, "VER", "LEC")).toBe("LEC +2.0 km/h");
    expect(speedDelta(0, "VER", "LEC")).toBe("Level");
    expect(speedDelta(null, "VER", "LEC")).toBe("—");
  });

  it("names who gets back on the throttle earlier", () => {
    expect(pickupDelta(-8.2, "VER", "LEC")).toBe("VER on throttle 8 m earlier");
    expect(pickupDelta(15, "VER", "LEC")).toBe("LEC on throttle 15 m earlier");
    expect(pickupDelta(0.2, "VER", "LEC")).toBe("Same point");
    expect(pickupDelta(null, "VER", "LEC")).toBe("—");
  });
});
