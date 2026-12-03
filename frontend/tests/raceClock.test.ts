import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useRaceClock } from "../src/hooks/useRaceClock";
import { formatClock } from "../src/utils/raceClock";

describe("formatClock", () => {
  it("writes minutes and seconds, minutes padded to two and allowed past 99", () => {
    expect(formatClock(545)).toBe("09:05");
    expect(formatClock(7425)).toBe("123:45");
    expect(formatClock(59.9)).toBe("00:59");
    expect(formatClock(0)).toBe("00:00");
  });

  it("shows 00:00 when there is no race time yet, never NaN", () => {
    expect(formatClock(null)).toBe("00:00");
    expect(formatClock(undefined)).toBe("00:00");
    expect(formatClock(Number.NaN)).toBe("00:00");
    expect(formatClock(-3)).toBe("00:00");
  });
});

type Input = Parameters<typeof useRaceClock>[0];

function clock(initial: Input) {
  vi.useFakeTimers();
  return renderHook((input: Input) => useRaceClock(input), { initialProps: initial });
}

const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe("useRaceClock", () => {
  it("ticks by the replay speed between polls", () => {
    const { result } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    expect(result.current).toBe(100);
    tick(3000);
    expect(result.current).toBe(112);
  });

  it("resyncs to a newer server value", () => {
    const { result, rerender } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    tick(3000);
    rerender({ serverSeconds: 130, ticking: true, speed: 4 });
    expect(result.current).toBe(130);
  });

  it("holds when the server is up to 2 real seconds behind, at any speed (no backwards step)", () => {
    const { result, rerender } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    tick(3000);  // 112 shown
    rerender({ serverSeconds: 106, ticking: true, speed: 4 });  // 6 race s = 1.5 real s behind at 4x
    expect(result.current).toBe(112);
    tick(1000);
    expect(result.current).toBeGreaterThanOrEqual(112);
  });

  it("snaps back when the server is more than 2 real seconds behind", () => {
    const { result, rerender } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    tick(3000);  // 112 shown
    rerender({ serverSeconds: 102, ticking: true, speed: 4 });  // 10 race s = 2.5 real s behind
    expect(result.current).toBe(102);
  });

  it("stays at 00:00 before lights-out even while the replay runs", () => {
    // Review: the server answers race time 0 on every poll before lap 1; the clock must not count up from it.
    const { result, rerender } = clock({ serverSeconds: 0, ticking: true, speed: 4 });
    tick(5000);
    rerender({ serverSeconds: 0, ticking: true, speed: 4 });
    tick(5000);
    expect(result.current).toBe(0);
  });

  it("stops a poll or two ahead when the server value stalls, never running on", () => {
    const { result } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    tick(60_000);
    expect(result.current).toBeLessThanOrEqual(116);  // 4 real seconds of slack at 4x
  });

  it("freezes at the shown time when the replay pauses, until a new server value comes", () => {
    const { result, rerender } = clock({ serverSeconds: 100, ticking: true, speed: 4 });
    tick(3000);  // 112 shown
    rerender({ serverSeconds: 100, ticking: false, speed: 4 });  // PAUSED arrives before the paused state
    expect(result.current).toBe(112);
    tick(5000);
    expect(result.current).toBe(112);
    rerender({ serverSeconds: 113, ticking: false, speed: 4 });
    expect(result.current).toBe(113);
  });

  it("shows the server value when it never ticked (no run, or scrubbing)", () => {
    const { result } = clock({ serverSeconds: 100, ticking: false, speed: 4 });
    tick(5000);
    expect(result.current).toBe(100);
  });

  it("never runs past the race's final time", () => {
    const { result, rerender } = clock({ serverSeconds: 100, ticking: true, speed: 4, endSeconds: 105 });
    tick(3000);
    expect(result.current).toBe(105);
    rerender({ serverSeconds: 400, ticking: false, speed: 4, endSeconds: 105 });  // polls after the flag
    expect(result.current).toBe(105);
  });

  it("has no time without a server value", () => {
    const { result } = clock({ serverSeconds: null, ticking: true, speed: 4 });
    tick(3000);
    expect(result.current).toBeNull();
  });
});
