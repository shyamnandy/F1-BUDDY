import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { RaceState } from "../src/api/types";
import * as fx from "./api-fixtures";
import { DriverToggle, LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const json = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
const never = () => new Promise<Response>(() => {});

// The same race one lap on: every running car has completed lap 31.
const raceState31: RaceState = {
  ...fx.raceState30, lap: 31,
  order: fx.raceState30.order.map((row) => (row.retired ? row : { ...row, laps_completed: 31 })),
};

const allRoutes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/telemetry": fx.telemetry,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/results": fx.results,
  "/api/sessions/11377/pace": fx.pace,
  "/api/anomalies": fx.anomalyList,
};

describe("Overview page", () => {
  it("shows the fan overview by default and the engineer overview when switched", async () => {
    stubApi(allRoutes);
    renderApp();

    expect(await screen.findByRole("heading", { name: "Key takeaways" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Result" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Speed trace" })).toBeNull();

    await userEvent.click(screen.getByRole("radio", { name: "Race Engineer" }));

    expect(await screen.findByRole("heading", { name: "Speed trace" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Race pace" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Result" })).toBeNull();
  });

  it("shows the race at the last lap by default", async () => {
    const { calls } = stubApi(allRoutes);
    renderApp();

    const order = await screen.findByRole("table", { name: "Running order at lap 30" });
    expect(within(order).getByRole("button", { name: "Select RUS" })).toBeInTheDocument();
    expect(calls).toContain("/api/sessions/11377/state");  // no lap: the server answers the last one
    expect(calls.some((call) => call.startsWith("/api/sessions/11377/state?"))).toBe(false);
  });

  it("draws the speed trace for the header driver at this lap", async () => {
    const { calls } = stubApi(allRoutes);
    renderApp("/?persona=engineer&drivers=3");

    // The figure names the lap the telemetry itself is for (the fixture is lap 28).
    expect(await screen.findByRole("figure", { name: /speed trace for VER/i })).toBeInTheDocument();
    expect(await screen.findByText(/3 samples/)).toBeInTheDocument();
    expect(calls).toContain("/api/telemetry?session_key=11377&driver_number=3&lap_number=30");
    expect(screen.queryByRole("combobox", { name: "Lap" })).toBeNull();  // the old pickers are gone
    expect(screen.queryByRole("combobox", { name: "Driver" })).toBeNull();
  });

  it("follows the race leader, and says so, until a car is picked", async () => {
    const { calls } = stubApi(allRoutes);
    renderApp("/?persona=engineer");

    expect(await screen.findByText("Race leader · RUS on lap 30")).toBeInTheDocument();
    expect(await screen.findByRole("figure", { name: /speed trace for RUS/i })).toBeInTheDocument();
    expect(calls).toContain("/api/telemetry?session_key=11377&driver_number=63&lap_number=30");
    expect(screen.queryByRole("button", { name: "Back to leader" })).toBeNull();
  });

  it("shows a picked car and goes back to the leader", async () => {
    stubApi(allRoutes);
    renderApp("/?persona=engineer&drivers=3", <LocationProbe />);

    expect(await screen.findByText("VER on lap 30")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to leader" }));

    expect(await screen.findByText("Race leader · RUS on lap 30")).toBeInTheDocument();
    expect(screen.getByTestId("location")).not.toHaveTextContent("drivers=");
  });

  it("asks for the speed trace of the chosen driver on this lap", async () => {
    const { posted } = stubApi({ ...allRoutes, "/api/ai/examples": fx.examplesFan,
      "POST /api/ai/query/stream": async () => new Response(JSON.stringify(fx.aiAnswer), { status: 200,
        headers: { "Content-Type": "application/json" } }) });
    renderApp("/?persona=engineer&drivers=3");
    const button = await screen.findByRole("button", { name: "Ask the assistant about Speed trace" });
    await waitFor(() => expect(screen.getByRole("region", { name: "Race at this moment" })).toHaveTextContent("Lap 30"));

    await userEvent.click(button);

    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({
      question: "Analyse VER's speed trace on lap 30.", card: "speed_trace", at_lap: 30, drivers: [3] });
  });

  it("selects the header driver from the running order", async () => {
    stubApi(allRoutes);
    renderApp("/?persona=engineer", <LocationProbe />);

    await userEvent.click(await screen.findByRole("button", { name: "Select VER" }));

    expect(screen.getByTestId("location")).toHaveTextContent("drivers=3");
    expect(await screen.findByRole("figure", { name: /speed trace for VER/i })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Select VER" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("keeps the trace on screen while the next lap's loads", async () => {
    const { calls } = stubApi({
      ...allRoutes,
      "/api/sessions/11377/state": (_body: unknown, url: URL) =>
        json(url.searchParams.get("lap") === "31" ? raceState31 : fx.raceState30),
      "/api/telemetry": (_body: unknown, url: URL) =>
        url.searchParams.get("lap_number") === "30" ? json(fx.telemetry) : never(),
    });
    renderApp("/?persona=engineer&drivers=3&view=full");  // the slider moves in Full race
    expect(await screen.findByRole("figure", { name: /speed trace for VER/i })).toBeInTheDocument();

    fireEvent.change(await screen.findByRole("slider", { name: "Lap" }), { target: { value: "31" } });

    await waitFor(() => expect(calls).toContain("/api/telemetry?session_key=11377&driver_number=3&lap_number=31"));
    expect(screen.getByRole("figure", { name: /speed trace for VER/i })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading the speed trace" })).toBeNull();
  });

  it("never shows the last driver's trace as the new driver's", async () => {
    const { calls } = stubApi({
      ...allRoutes,
      "/api/telemetry": (_body: unknown, url: URL) =>
        url.searchParams.get("driver_number") === "3" ? json(fx.telemetry) : never(),
    });
    renderApp("/?persona=engineer&drivers=3,63", <DriverToggle driver={3} />);
    expect(await screen.findByRole("figure", { name: /speed trace for VER/i })).toBeInTheDocument();

    // Removing VER makes RUS the first driver; VER's trace must not stand in for his.
    await userEvent.click(screen.getByRole("button", { name: "Toggle driver 3" }));

    await waitFor(() => expect(calls).toContain("/api/telemetry?session_key=11377&driver_number=63&lap_number=30"));
    expect(screen.getByRole("status", { name: "Loading the speed trace" })).toBeInTheDocument();
    expect(screen.queryByRole("figure")).toBeNull();
  });

  it("says when the chosen driver didn't complete this lap, without asking for telemetry", async () => {
    const { calls } = stubApi(allRoutes);
    renderApp("/?persona=engineer&drivers=23");  // ALB retired with 29 laps

    expect(await screen.findByText("ALB didn't complete lap 30.")).toBeInTheDocument();
    expect(screen.queryByRole("figure")).toBeNull();
    expect(calls.some((call) => call.startsWith("/api/telemetry"))).toBe(false);
  });

  it("says when a running car hasn't completed this lap yet", async () => {
    // A lapped car (or one whose latest lap isn't stored yet) isn't retired: it just isn't there yet.
    const lapped: RaceState = {
      ...fx.raceState30,
      order: fx.raceState30.order.map((row) => (row.acronym === "VER" ? { ...row, laps_completed: 29 } : row)),
    };
    const { calls } = stubApi({ ...allRoutes, "/api/sessions/11377/state": lapped });
    renderApp("/?persona=engineer&drivers=3");

    expect(await screen.findByText("VER hasn't completed lap 30 yet.")).toBeInTheDocument();
    expect(calls.some((call) => call.startsWith("/api/telemetry"))).toBe(false);
  });

  it("says when the chosen driver has no lap at all at this moment", async () => {
    // The order lists only cars with a timed lap: one that never started, or stopped on lap 1, isn't in it.
    const stroll = {
      driver_number: 18, name_acronym: "STR", full_name: "Lance STROLL", broadcast_name: "L STROLL",
      team_name: "Aston Martin", team_colour: "229971", headshot_url: null,
    };
    const { calls } = stubApi({ ...allRoutes, "/api/sessions/11377/drivers": [...fx.drivers, stroll] });
    renderApp("/?persona=engineer&drivers=18");

    expect(await screen.findByText("STR has no lap 30 in the data.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(calls.some((call) => call.startsWith("/api/telemetry"))).toBe(false);
  });

  it("shows the state of every part of the pipeline", async () => {
    stubApi(allRoutes);
    renderApp("/?persona=engineer");

    const status = await screen.findByRole("region", { name: /data trust/i });
    expect(await within(status).findByText(/consumer/i)).toBeInTheDocument();
    expect(await within(status).findByText(/5,906/)).toBeInTheDocument();
    expect(within(status).getAllByText(/online/i).length).toBeGreaterThanOrEqual(2);
  });

  it("tells a database outage (API answers 503) apart from an unreachable API", async () => {
    stubApi({
      ...allRoutes,
      "/health": async () => new Response(JSON.stringify({ status: "down", db: "down" }), { status: 503 }),
    });
    renderApp("/?persona=engineer");
    const status = await screen.findByRole("region", { name: /data trust/i });
    expect(await within(status).findByText("Down")).toBeInTheDocument();
    expect(within(status).getByText("API").nextElementSibling).toHaveTextContent("Online");
  });

  it("reports the API as unreachable when the request itself fails", async () => {
    stubApi({ ...allRoutes, "/health": async () => { throw new TypeError("Failed to fetch"); } });
    renderApp("/?persona=engineer");
    const status = await screen.findByRole("region", { name: /data trust/i });
    expect(await within(status).findByText("Unreachable")).toBeInTheDocument();
  });

  it("explains a slow first response as the free backend waking up", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // A sleeping backend answers nothing; the shell watches the first request, the session list.
    const never = () => new Promise<Response>(() => {});
    stubApi({ ...allRoutes, "/api/sessions": never, "/health": never });
    renderApp();

    await act(async () => { vi.advanceTimersByTime(4000); });

    expect(screen.getByText(/waking up the backend/i)).toBeInTheDocument();
  });
});
