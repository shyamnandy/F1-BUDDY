import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ReplayStatus } from "../src/api/types";
import { SETTLE_MS } from "../src/components/race/LapSlider";
import { ASSISTANT_PANEL_ID } from "../src/state/assistant";
import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

const stateAt = (lap: number) => ({ ...fx.raceState30, lap });

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": stateAt(9),
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

// A paced run of this session; the replay clock sits in lap 9 (the state route answers lap 9 for it).
const running = { ...fx.replayStatusRunning, run: { ...fx.replayStatusRunning.run!, session_key: 11377 } } as ReplayStatus;
const completed = { ...running, run: { ...running.run!, status: "COMPLETED", finished_at: "2026-11-29T19:30:00Z" } };

/** Answers lap N for ?lap=N and lap 9 for the replay clock. */
const stateByLap = (_body: unknown, url: URL) => {
  const lap = Number(url.searchParams.get("lap") ?? 9);
  return Promise.resolve(new Response(JSON.stringify(stateAt(lap)), { status: 200 }));
};

const viewSwitch = () => screen.getByRole("radiogroup", { name: "View" });
const knows = () => within(document.getElementById(ASSISTANT_PANEL_ID)!).getByTestId("assistant-knows");
const location = () => screen.getByTestId("location");
const slider = () => screen.getByRole("slider", { name: "Lap" });

describe("the view (Live / Full race)", () => {
  it("is live by default, and the assistant knows up to the lap on screen", async () => {
    stubApi(routes);
    renderApp("/");

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(within(viewSwitch()).getByRole("radio", { name: "Live" })).toHaveAttribute("aria-checked", "true");
  });

  it("knows the full race with view=full", async () => {
    stubApi(routes);
    renderApp("/?view=full");

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: full race"));
    expect(within(viewSwitch()).getByRole("radio", { name: "Full race" })).toHaveAttribute("aria-checked", "true");
  });

  it("has no cutoff once the last lap is on screen", async () => {
    stubApi({ ...routes, "/api/sessions/11377/state": stateAt(51) });
    renderApp("/");

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: full race"));
  });

  it("switches from the top bar and puts the view in the link", async () => {
    stubApi(routes);
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));

    await userEvent.click(within(viewSwitch()).getByRole("radio", { name: "Full race" }));
    expect(location()).toHaveTextContent("view=full");
    expect(knows()).toHaveTextContent("Knows: full race");

    await userEvent.click(within(viewSwitch()).getByRole("radio", { name: "Live" }));
    expect(location()).not.toHaveTextContent("view=");
    expect(knows()).toHaveTextContent("Knows: up to lap 9");
  });

  it("follows the stream in Live mode whatever lap the link names", async () => {
    // Nobody picks the lap in Live mode: a link at lap 40 while the stream is at lap 9 shows lap 9.
    stubApi({ ...routes, "/api/replay/status": running, "/api/sessions/11377/state": stateByLap });
    renderApp("/?lap=40");

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(slider()).toHaveValue("9");
  });
  it("switches to the full race once when the run completes, and stays live if switched back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let status: ReplayStatus = running;
    stubApi({ ...routes, "/api/replay/status": () => Promise.resolve(new Response(JSON.stringify(status))) });
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(location()).not.toHaveTextContent("view=");

    status = completed as ReplayStatus;
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });  // the status poll during a run
    await waitFor(() => expect(location()).toHaveTextContent("view=full"));

    fireEvent.click(within(viewSwitch()).getByRole("radio", { name: "Live" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });  // the next polls see the same run
    expect(location()).not.toHaveTextContent("view=");
  });

  it("doesn't switch for a run that finished before the page opened", async () => {
    stubApi({ ...routes, "/api/replay/status": completed });
    renderApp("/", <LocationProbe />);

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(location()).not.toHaveTextContent("view=");
  });

  it("keeps the slider read-only in Live mode during a run", async () => {
    stubApi({ ...routes, "/api/replay/status": running, "/api/sessions/11377/state": stateByLap });
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));

    expect(slider()).toBeDisabled();
    fireEvent.change(slider(), { target: { value: "5" } });
    await act(() => new Promise((resolve) => setTimeout(resolve, SETTLE_MS + 50)));
    expect(location()).not.toHaveTextContent("lap=");
    expect(knows()).toHaveTextContent("Knows: up to lap 9");
  });
  it("lets the slider go anywhere in the full race view", async () => {
    stubApi({ ...routes, "/api/replay/status": running, "/api/sessions/11377/state": stateByLap });
    renderApp("/?view=full", <LocationProbe />);
    await waitFor(() => expect(slider()).toHaveValue("9"));

    fireEvent.change(slider(), { target: { value: "30" } });
    await waitFor(() => expect(location()).toHaveTextContent("lap=30"));
  });

  it("shades only the race periods that have started by the lap on screen", async () => {
    // The Safety Cars come out on laps 31 and 36: at lap 9 the slider must not show them coming.
    stubApi(routes);
    renderApp("/");
    await waitFor(() => expect(slider()).toHaveValue("9"));
    expect(document.querySelectorAll("[data-period]")).toHaveLength(0);
    expect(slider()).not.toHaveAccessibleDescription(/Safety Car/);
  });

  it("shades every race period in the full race view", async () => {
    stubApi(routes);
    renderApp("/?view=full");
    await waitFor(() => expect(slider()).toHaveValue("9"));
    expect(document.querySelectorAll("[data-period]")).toHaveLength(2);
  });
});

describe("the view while a replay starts, stalls or stops (review of Part C)", () => {
  const idle = { ...fx.replayStatus, run: null, replay_clock: null };
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

  it("stays live and keeps the slider cap when a run starts while the page shows the last lap", async () => {
    // C1: the lap-51 answer for "no run" bridges the new run's first request (keepPreviousData); it is not the stream.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let status: unknown = idle;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    stubApi({
      ...routes,
      "/api/replay/status": () => json(status),
      "/api/sessions/11377/state": async (_b: unknown, url: URL) => {
        if (url.searchParams.has("at")) await gate;
        return new Response(JSON.stringify(stateAt(url.searchParams.has("at") ? 9 : 51)), { status: 200 });
      },
    });
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: full race"));

    status = running;
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });  // the idle status poll sees the run
    expect(location()).not.toHaveTextContent("view=full");
    expect(screen.queryByTestId("assistant-knows")).toBeNull();  // lap unknown: nothing is claimed
    expect(screen.getByRole("region", { name: "Result" })).toHaveTextContent("Revealed at the chequered flag");

    release();
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(location()).not.toHaveTextContent("view=full");
    fireEvent.change(slider(), { target: { value: "30" } });
    expect(slider()).toHaveValue("9");
  });

  it("locks the final-only cards while a run is on but the replay clock isn't known yet", async () => {
    stubApi({
      ...routes,
      "/api/replay/status": { ...running, replay_clock: null },
      "/api/sessions/11377/state": stateAt(51),  // the server answers the last lap without a lap or clock
    });
    renderApp("/");

    expect(await screen.findByRole("region", { name: "Result" })).toHaveTextContent("Revealed at the chequered flag");
    expect(screen.queryByTestId("assistant-knows")).toBeNull();
  });

  it("stays where the stream stopped when a run stops early, so Live doesn't fall back to the whole race", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let status: unknown = running;
    stubApi({
      ...routes,
      "/api/replay/status": () => json(status),
      "/api/sessions/11377/state": (_b: unknown, url: URL) => json(stateAt(
        url.searchParams.has("at") ? 9 : url.searchParams.has("lap") ? Number(url.searchParams.get("lap")) : 51)),
    });
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));

    status = { ...running, run: { ...running.run!, status: "STOPPED", finished_at: "2026-11-29T19:30:00Z" } };
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });

    await waitFor(() => expect(screen.queryByText("Following the replay clock")).toBeNull());
    expect(knows()).toHaveTextContent("Knows: up to lap 9");
    expect(location()).not.toHaveTextContent("view=full");
    expect(screen.queryByTestId("live-signal")).toBeNull();
  });

  it("shows where an interrupted run stopped to a page opened afterwards", async () => {
    const interrupted = { ...running, run: { ...running.run!, status: "INTERRUPTED" } };
    stubApi({ ...routes, "/api/replay/status": interrupted, "/api/sessions/11377/state": stateByLap });
    renderApp("/");

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 9"));
    expect(screen.getByRole("region", { name: "Result" })).toHaveTextContent("Revealed at the chequered flag");
  });
  it("shows a new run from the race start before its first data, never the last lap", async () => {
    const { calls } = stubApi({
      ...routes,
      "/api/replay/status": { ...running, replay_clock: null },
      "/api/sessions/11377/state": (_b: unknown, url: URL) => json({
        ...stateAt(url.searchParams.has("at") ? 0 : 51), race_time_s: url.searchParams.has("at") ? 0 : 5882.4 }),
    });
    renderApp("/?lap=51");
    const strip = () => screen.getByRole("region", { name: "Race at this moment" });

    await waitFor(() =>
      expect(calls.map(decodeURIComponent)).toContain("/api/sessions/11377/state?at=2026-09-26T11:00:00Z"));
    await waitFor(() => expect(strip()).toHaveTextContent("Race clock 00:00"));
    expect(strip()).not.toHaveTextContent("Lap 51");
    expect(calls).not.toContain("/api/sessions/11377/state");  // the last lap (only the clock's end is asked for)
    expect(within(strip()).getByTestId("live-signal")).toBeInTheDocument();
  });
  it("keeps a lap the link names in Live mode when there is no run to follow", async () => {
    stubApi({ ...routes, "/api/sessions/11377/state": stateByLap });
    renderApp("/?lap=5", <LocationProbe />);

    await waitFor(() => expect(knows()).toHaveTextContent("Knows: up to lap 5"));
    expect(slider()).toBeDisabled();
  });
  it("shades no Safety Car band while the lap on screen is still unknown", async () => {
    stubApi({
      ...routes,
      "/api/replay/status": () => json(idle),
      "/api/sessions/11377/state": () => new Promise<Response>(() => {}),
    });
    renderApp("/");

    await waitFor(() => expect(slider()).toBeInTheDocument());
    expect(document.querySelectorAll("[data-period]")).toHaveLength(0);
  });
});
