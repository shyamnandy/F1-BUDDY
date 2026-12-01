import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { RaceState, TrackStatus } from "../src/api/types";
import { RaceStrip } from "../src/components/race/RaceStrip";
import * as fx from "./api-fixtures";

const strip = () => screen.getByRole("region", { name: "Race at this moment" });

const withTrack = (status: TrackStatus["status"], message = fx.raceState30.track_status.message): RaceState =>
  ({ ...fx.raceState30, track_status: { status, message } });

describe("RaceStrip", () => {
  it("shows the place, lap of total, race time, flag and weather", () => {
    render(<RaceStrip session={fx.sessionDetail} state={fx.raceState30} loading={false} />);

    const expected = [
      "Baku, Azerbaijan", "2026 Race · 26 Sep 2026", "Lap 30 / 51", "Race time 53:55", "Green flag",
      "YELLOW IN TRACK SECTOR 6", "Air 26.4 °C · Track 42.8 °C · Dry · Wind 1.5 m/s SW", "HISTORICAL REPLAY",
    ];
    for (const text of expected) expect(strip()).toHaveTextContent(text);
    // In the brief's order, left to right.
    const content = (strip().textContent ?? "").replace(/\s+/g, " ");
    const positions = expected.map((text) => content.indexOf(text));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(screen.getByTitle("Recorded race data replayed from OpenF1. Not live."))
      .toHaveTextContent("HISTORICAL REPLAY");
  });

  it("names the Safety Car", () => {
    const { rerender } = render(<RaceStrip session={fx.sessionDetail} state={withTrack("SC")} loading={false} />);
    expect(strip()).toHaveTextContent("Safety Car");
    expect(strip()).not.toHaveTextContent("Green flag");

    const others: [TrackStatus["status"], string][] =
      [["VSC", "Virtual Safety Car"], ["RED", "Red flag"], ["CHEQUERED", "Chequered flag"]];
    for (const [status, label] of others) {
      rerender(<RaceStrip session={fx.sessionDetail} state={withTrack(status)} loading={false} />);
      expect(strip()).toHaveTextContent(label);
    }
  });

  it("keeps a long race-control message whole in its title", () => {
    const long = "FIA STEWARDS: TURN 1 INCIDENT INVOLVING CARS 81 (PIA) AND 12 (ANT) NOTED - "
      + "CAUSING A COLLISION, WILL BE INVESTIGATED AFTER THE RACE";
    const message = { ...fx.raceState30.track_status.message, message: long };
    render(<RaceStrip session={fx.sessionDetail} state={withTrack("GREEN", message)} loading={false} />);

    const shown = screen.getByTitle(long);
    expect(shown).toHaveTextContent(long);
    expect(shown).toHaveClass("truncate");
  });

  it("shows dashes when the weather and the moment are missing", () => {
    // Review Focus 2: a replay that has just started answers lap 0 with nothing measured yet.
    const justStarted: RaceState = {
      ...fx.raceState30, lap: 0, moment: null, race_time_s: null, weather: null, order: [], fastest_lap: null,
      track_status: { status: "GREEN", message: null },
    };
    render(<RaceStrip session={fx.sessionDetail} state={justStarted} loading={false} />);

    expect(strip()).toHaveTextContent("Lap — / 51");
    expect(strip()).toHaveTextContent("Race time —");
    expect(strip()).toHaveTextContent("Weather —");
    expect(strip()).toHaveTextContent("HISTORICAL REPLAY");
  });

  it("shows a skeleton while loading and keeps the replay badge", () => {
    render(<RaceStrip loading />);

    expect(screen.getByRole("status", { name: "Loading the race" })).toBeInTheDocument();
    expect(strip()).toHaveTextContent("HISTORICAL REPLAY");
  });
});
