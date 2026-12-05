import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { RaceState, TrackStatus } from "../src/api/types";
import { HeroBand, heroEyebrow } from "../src/components/layout/HeroBand";
import * as fx from "./api-fixtures";

const strip = () => screen.getByRole("region", { name: "Race at this moment" });

const withTrack = (status: TrackStatus["status"], message = fx.raceState30.track_status.message): RaceState =>
  ({ ...fx.raceState30, track_status: { status, message } });

describe("HeroBand", () => {
  it("shows the place, lap of total, race time, flag and weather", () => {
    render(<HeroBand session={fx.sessionDetail} state={fx.raceState30} loading={false} />);

    const expected = [
      "Baku, Azerbaijan", "2026 Race · 26 Sep 2026", "Race clock 53:55", "Lap 30 / 51", "Green flag",
      "Yellow in track sector 6", "Air 26.4 °C", "Track 42.8 °C", "Dry", "Wind 1.5 m/s SW",
    ];
    for (const text of expected) expect(strip()).toHaveTextContent(text);
    // In the brief's order, left to right.
    const content = (strip().textContent ?? "").replace(/\s+/g, " ");
    const positions = expected.map((text) => content.indexOf(text));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    // The badge moved to the top bar's status chip.
    expect(strip()).not.toHaveTextContent("HISTORICAL REPLAY");
  });

  it("ticks the large clock by the replay speed while it follows a run", () => {
    vi.useFakeTimers();
    render(<HeroBand session={fx.sessionDetail} state={fx.raceState30} loading={false}
      clock={{ ticking: true, speed: 4 }} />);
    expect(strip()).toHaveTextContent("Race clock 53:55");
    act(() => { vi.advanceTimersByTime(2000); });
    const clock = screen.getByText("54:03");
    expect(clock).toHaveClass("tabular");
    expect(strip()).not.toHaveTextContent("Race time");
  });

  it("names the Safety Car", () => {
    const { rerender } = render(<HeroBand session={fx.sessionDetail} state={withTrack("SC")} loading={false} />);
    expect(strip()).toHaveTextContent("Safety Car");
    expect(strip()).not.toHaveTextContent("Green flag");

    const others: [TrackStatus["status"], string][] =
      [["VSC", "Virtual Safety Car"], ["RED", "Red flag"], ["CHEQUERED", "Chequered flag"]];
    for (const [status, label] of others) {
      rerender(<HeroBand session={fx.sessionDetail} state={withTrack(status)} loading={false} />);
      expect(strip()).toHaveTextContent(label);
    }
  });

  it("keeps a long race-control message whole in its title", () => {
    const long = "FIA STEWARDS: TURN 1 INCIDENT INVOLVING CARS 81 (PIA) AND 12 (ANT) NOTED - "
      + "CAUSING A COLLISION, WILL BE INVESTIGATED AFTER THE RACE";
    const message = { ...fx.raceState30.track_status.message, message: long };
    render(<HeroBand session={fx.sessionDetail} state={withTrack("GREEN", message)} loading={false} />);

    const shown = screen.getByTitle(long);
    expect(shown.textContent).toBe(long.charAt(0) + long.slice(1).toLowerCase());  // read as a sentence
    expect(shown).toHaveClass("truncate");
  });

  it("shows dashes when the weather and the moment are missing", () => {
    // Review Focus 2: a replay that has just started answers lap 0 with nothing measured yet.
    const justStarted: RaceState = {
      ...fx.raceState30, lap: 0, moment: null, race_time_s: null, weather: null, order: [], fastest_lap: null,
      track_status: { status: "GREEN", message: null },
    };
    render(<HeroBand session={fx.sessionDetail} state={justStarted} loading={false} />);

    expect(strip()).toHaveTextContent("Lap — / 51");
    expect(strip()).toHaveTextContent("Race clock 00:00");  // Review Focus 4: never NaN:NaN
    expect(strip()).toHaveTextContent("Weather —");
  });

  it("shows a skeleton while loading", () => {
    render(<HeroBand loading />);

    expect(screen.getByRole("status", { name: "Loading the race" })).toBeInTheDocument();
  });

  it("reads the race in one sentence, politely announced", () => {
    render(<HeroBand session={fx.sessionDetail} state={fx.raceState30} drivers={fx.drivers} loading={false} />);
    const headline = screen.getByText("Russell leads PIA by 11.5 s");
    expect(headline).toHaveAttribute("aria-live", "polite");
  });

  it("says what kind of moment it is, and pulses only while a replay plays", () => {
    expect(heroEyebrow({ playing: true, live: true })).toBe("Live replay");
    expect(heroEyebrow({ playing: false, live: true })).toBe("Lap by lap");
    expect(heroEyebrow({ playing: false, live: false })).toBe("Full race");
    const { rerender } = render(<HeroBand session={fx.sessionDetail} state={fx.raceState30} loading={false}
      clock={{ ticking: false, speed: 1, signal: false }} />);
    expect(screen.queryByTestId("live-signal")).toBeNull();
    expect(strip().querySelectorAll("[class*='animate-ring']")).toHaveLength(0);
    rerender(<HeroBand session={fx.sessionDetail} state={fx.raceState30} loading={false}
      clock={{ ticking: true, speed: 1, signal: true }} />);
    expect(screen.getByTestId("live-signal")).toHaveTextContent("Replay playing");
  });
});
