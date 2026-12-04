import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import type { RaceState, ReplayStatus, RunStatus } from "../src/api/types";
import { chipText, StatusChip } from "../src/components/layout/StatusChip";
import * as fx from "./api-fixtures";

const atLap = (lap: number): RaceState => ({ ...fx.raceState30, lap });
const withRun = (status: RunStatus): ReplayStatus =>
  ({ ...fx.replayStatus, run: { ...fx.replayStatus.run, status } }) as ReplayStatus;
const noRun = { ...fx.replayStatus, run: null } as ReplayStatus;

describe("chipText", () => {
  it("says live replay with the place, the year and the lap while a run is under way", () => {
    expect(chipText(withRun("RUNNING"), atLap(9), fx.sessionDetail))
      .toEqual({ label: "Live replay · Baku 2026 · Lap 9/51", live: true });
  });

  it("shows no lap number before lights-out", () => {
    expect(chipText(withRun("RUNNING"), atLap(0), fx.sessionDetail).label).toBe("Live replay · Baku 2026 · Lap —/51");
  });

  it("takes the place and year from the session, not a fixed name", () => {
    const monza = { ...fx.sessionDetail, location: "Monza", year: 2025 };
    expect(chipText(withRun("RUNNING"), atLap(9), monza).label).toBe("Live replay · Monza 2025 · Lap 9/51");
  });

  it("says the replay is paused", () => {
    expect(chipText(withRun("PAUSED"), atLap(9), fx.sessionDetail)).toEqual({ label: "Replay paused", live: false });
  });

  it("says historical replay without a run", () => {
    expect(chipText(noRun, atLap(9), fx.sessionDetail)).toEqual({ label: "Historical replay", live: false });
    expect(chipText(undefined, undefined, undefined)).toEqual({ label: "Historical replay", live: false });
  });

  it("says the race finished at the last lap, not for an old completed run at an earlier lap", () => {
    expect(chipText(withRun("COMPLETED"), atLap(51), fx.sessionDetail).label).toBe("Race finished");
    expect(chipText(withRun("COMPLETED"), atLap(30), fx.sessionDetail).label).toBe("Historical replay");
    expect(chipText(noRun, atLap(51), fx.sessionDetail).label).toBe("Race finished");
    expect(chipText(withRun("RUNNING"), atLap(51), fx.sessionDetail).label).toBe("Race finished");
  });
});

describe("StatusChip", () => {
  it("shows the words, with a dot that only repeats them", () => {
    render(<MemoryRouter><StatusChip status={withRun("RUNNING")} state={atLap(9)} session={fx.sessionDetail} /></MemoryRouter>);
    expect(screen.getByText("Live replay · Baku 2026 · Lap 9/51")).toBeInTheDocument();
  });
});
