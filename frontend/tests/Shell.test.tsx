import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SETTLE_MS } from "../src/components/race/LapSlider";
import { ASSISTANT_PANEL_ID } from "../src/state/assistant";
import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, SessionSwitch, stubApi, type Routes } from "./helpers";

const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/state": fx.raceState30,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

// An older race, listed after the newest (the API sorts newest first).
const older = {
  ...fx.sessions.items[0], session_key: 9158, year: 2025, date_start: "2025-09-21T11:00:00Z",
  date_end: "2025-09-21T13:00:00Z",
};
const twoSessions = { ...fx.sessions, items: [fx.sessions.items[0], older], total: 2 };

const location = () => screen.getByTestId("location");
const strip = () => screen.getByRole("region", { name: "Race at this moment" });

describe("the shell", () => {
  it("picks the newest session without a session picker or a driver menu", async () => {
    stubApi({ ...routes, "/api/sessions": twoSessions });
    renderApp();

    await waitFor(() => expect(strip()).toHaveTextContent("Lap 30 / 51"));
    expect(strip()).toHaveTextContent("Baku, Azerbaijan");
    expect(screen.queryByRole("combobox", { name: "Session" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Add driver" })).toBeNull();
  });

  it("names the page for screen readers and the tab, and keeps the assistant in its own column beside it", async () => {
    stubApi(routes);
    const { container } = renderApp("/?session=11377");

    expect(await screen.findByRole("heading", { level: 1, name: "Race overview" })).toBeInTheDocument();
    expect(document.title).toBe("Race overview · F1 Buddy");
    const panel = document.getElementById(ASSISTANT_PANEL_ID);
    const main = container.querySelector("main");
    expect(panel).not.toBeNull();
    // The assistant is a column of the shell's grid, not an item inside the main column.
    expect(main?.contains(panel)).toBe(false);
    expect(panel?.parentElement).toBe(main?.closest("[data-shell]"));
  });

  it("never shows the last session's race as the newly chosen one", async () => {
    // m24: keepPreviousData would otherwise bridge the session change with the old race.
    stubApi({
      ...routes,
      "/api/sessions": twoSessions,
      "/api/sessions/9158": { ...fx.sessionDetail, ...older, periods: [] },
      "/api/sessions/9158/state": () => new Promise<Response>(() => {}),
    });
    renderApp("/", <><LocationProbe /><SessionSwitch to={9158} /></>);
    await waitFor(() => expect(strip()).toHaveTextContent("Lap 30 / 51"));

    await userEvent.click(screen.getByRole("button", { name: "Session 9158" }));

    expect(location()).toHaveTextContent("session=9158");
    expect(await within(strip()).findByRole("status", { name: "Loading the race" })).toBeInTheDocument();
    expect(strip()).not.toHaveTextContent("Lap 30 / 51");
  });

  it("switches persona and theme from the header and puts the persona in the link", async () => {
    stubApi(routes);
    renderApp("/", <LocationProbe />);

    const engineer = await screen.findByRole("radio", { name: "Race Engineer" });
    await userEvent.click(engineer);
    expect(engineer).toHaveAttribute("aria-checked", "true");
    expect(location()).toHaveTextContent("persona=engineer");

    await userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });

  it("asks for the state at the lap the slider moves to (Full race)", async () => {
    const { calls } = stubApi(routes);
    renderApp("/?view=full", <LocationProbe />);

    const slider = await screen.findByRole("slider", { name: "Lap" });
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "Lap 30 of 51"));
    expect(calls).toContain("/api/sessions/11377/state");  // no lap: the server answers the last one

    fireEvent.change(slider, { target: { value: "33" } });

    await waitFor(() => expect(calls).toContain("/api/sessions/11377/state?lap=33"));
    expect(location()).toHaveTextContent("lap=33");
    expect(slider).toHaveAttribute("aria-valuetext", "Lap 33 of 51");
  });

  it("asks for the state once per drag, at the lap where the thumb settles", async () => {
    // I1: every input event used to commit its lap, so one drag across the race sent about 50 /state requests (and
    // as many speed traces with a driver chosen), each loading the whole race on a 0.1-CPU host.
    const { calls } = stubApi(routes);
    renderApp("/?view=full", <LocationProbe />);
    const slider = await screen.findByRole("slider", { name: "Lap" });
    await waitFor(() => expect(slider).toHaveAttribute("aria-valuetext", "Lap 30 of 51"));
    const lapRequests = () => calls.filter((call) => call.startsWith("/api/sessions/11377/state?lap="));

    // Fake timeouts that still pass with real time, so the queries and waitFor keep working.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
    for (let lap = 31; lap <= 45; lap += 1) {
      fireEvent.change(slider, { target: { value: String(lap) } });
      act(() => vi.advanceTimersByTime(20));  // a drag: one input event every 20 ms
    }
    expect(slider).toHaveAttribute("aria-valuetext", "Lap 45 of 51");  // the thumb's lap, before any request
    expect(lapRequests()).toEqual([]);

    await act(() => vi.advanceTimersByTimeAsync(SETTLE_MS));
    await waitFor(() => expect(lapRequests()).toEqual(["/api/sessions/11377/state?lap=45"]));
    expect(location()).toHaveTextContent("lap=45");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(lapRequests()).toHaveLength(1);
  });

  it("follows the replay clock during a run in Live mode, with the slider read-only and the green signal on", async () => {
    const running = {
      ...fx.replayStatus,
      run: { ...fx.replayStatus.run, status: "RUNNING" },
      replay_clock: "2026-09-26T12:06:30Z",
    };
    const { calls } = stubApi({ ...routes, "/api/replay/status": running });
    renderApp("/?lap=20");  // a lap in the link doesn't hold Live mode back from the stream

    expect(await screen.findByText("Following the replay clock")).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.map(decodeURIComponent)).toContain("/api/sessions/11377/state?at=2026-09-26T12:06:30Z"));
    expect(calls).not.toContain("/api/sessions/11377/state?lap=20");
    expect(screen.getByRole("slider", { name: "Lap" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Follow replay" })).toBeNull();
    expect(within(strip()).getByTestId("live-signal")).toHaveTextContent("Replay playing");
  });

  it("lets Full race scrub away from the replay clock and follow it again", async () => {
    const running = {
      ...fx.replayStatus,
      run: { ...fx.replayStatus.run, status: "RUNNING" },
      replay_clock: "2026-09-26T12:06:30Z",
    };
    stubApi({ ...routes, "/api/replay/status": running });
    renderApp("/?view=full");

    expect(await screen.findByText("Following the replay clock")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "Lap" }), { target: { value: "20" } });
    await userEvent.click(await screen.findByRole("button", { name: "Follow replay" }));
    expect(await screen.findByText("Following the replay clock")).toBeInTheDocument();
  });

  it("shows no green signal without a replay playing", async () => {
    stubApi(routes);
    renderApp("/");
    await waitFor(() => expect(strip()).toHaveTextContent("Race clock"));
    expect(screen.queryByTestId("live-signal")).toBeNull();
  });

  it("stops the race clock at the chequered flag while the replay plays on", async () => {
    // Review: after the flag the followed state's race time keeps growing (telemetry runs on for minutes).
    const running = {
      ...fx.replayStatus, run: { ...fx.replayStatus.run, status: "RUNNING", effective_speed: 4 },
      replay_clock: "2026-09-26T12:48:00Z",
    };
    const finalLap = { ...fx.raceState30, lap: 51, race_time_s: 5882.4 };  // 98:02 at the flag
    stubApi({
      ...routes,
      "/api/replay/status": running,
      "/api/sessions/11377/state": (_body: unknown, url: URL) => Promise.resolve(new Response(JSON.stringify(
        url.searchParams.get("lap") === "51" ? finalLap : { ...finalLap, race_time_s: 6287.9 }), { status: 200 })),
    });
    renderApp("/");

    await waitFor(() => expect(strip()).toHaveTextContent("Race clock 98:02"));
    expect(strip()).not.toHaveTextContent("104:47");
  });

  it("shows the API's error message when a request fails", async () => {
    stubApi({ ...routes, "/api/sessions": undefined });
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent("Not found.");
    // The status chip (the honesty line) never goes away: without a race it says the replay isn't live.
    expect(screen.getByTestId("status-chip")).toHaveTextContent("Historical replay");
  });
});
