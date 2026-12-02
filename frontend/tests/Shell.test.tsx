import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NAV } from "../src/components/layout/nav";
import { SETTLE_MS } from "../src/components/race/LapSlider";
import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi, type Routes } from "./helpers";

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
  it("lists the sessions and picks the newest", async () => {
    stubApi({ ...routes, "/api/sessions": twoSessions });
    renderApp();

    const picker = await screen.findByRole("combobox", { name: "Session" });
    expect(await within(picker).findByRole("option", { name: "2026 Baku · Race" })).toBeInTheDocument();
    expect(within(picker).getByRole("option", { name: "2025 Baku · Race" })).toBeInTheDocument();
    expect(picker).toHaveValue("11377");
    await waitFor(() => expect(strip()).toHaveTextContent("Lap 30 / 51"));
    expect(strip()).toHaveTextContent("Baku, Azerbaijan");
  });

  it("never shows the last session's race as the newly chosen one", async () => {
    // m24: keepPreviousData would otherwise bridge the session change with the old race.
    stubApi({
      ...routes,
      "/api/sessions": twoSessions,
      "/api/sessions/9158": { ...fx.sessionDetail, ...older, periods: [] },
      "/api/sessions/9158/state": () => new Promise<Response>(() => {}),
    });
    renderApp("/", <LocationProbe />);
    await waitFor(() => expect(strip()).toHaveTextContent("Lap 30 / 51"));

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Session" }), "9158");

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

  it("adds up to two drivers as chips and removes them", async () => {
    const piastri = {
      driver_number: 81, name_acronym: "PIA", full_name: "Oscar PIASTRI", broadcast_name: "O PIASTRI",
      team_name: "McLaren", team_colour: "F47600", headshot_url: null,
    };
    stubApi({ ...routes, "/api/sessions/11377/drivers": [...fx.drivers, piastri] });
    renderApp("/", <LocationProbe />);

    const add = await screen.findByRole("combobox", { name: "Add driver" });
    await within(add).findByRole("option", { name: /VER/ });
    await userEvent.selectOptions(add, "3");
    expect(await screen.findByRole("button", { name: "Remove VER" })).toBeInTheDocument();
    await userEvent.selectOptions(add, "63");
    await userEvent.selectOptions(add, "81");

    // A third driver replaces the oldest: two at most.
    expect(location()).toHaveTextContent("drivers=63,81");
    expect(screen.queryByRole("button", { name: "Remove VER" })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove RUS" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Remove PIA" }));
    expect(location()).toHaveTextContent("drivers=63");
    expect(screen.queryByRole("button", { name: "Remove PIA" })).toBeNull();
  });

  it("asks for the state at the lap the slider moves to", async () => {
    const { calls } = stubApi(routes);
    renderApp("/", <LocationProbe />);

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
    renderApp("/", <LocationProbe />);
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

  it("follows the replay clock during a run", async () => {
    const running = {
      ...fx.replayStatus,
      run: { ...fx.replayStatus.run, status: "RUNNING" },
      replay_clock: "2026-09-26T12:06:30Z",
    };
    const { calls } = stubApi({ ...routes, "/api/replay/status": running });
    renderApp();

    expect(await screen.findByText("Following the replay clock")).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.map(decodeURIComponent)).toContain("/api/sessions/11377/state?at=2026-09-26T12:06:30Z"));

    // Scrubbing leaves the clock; "Follow replay" goes back to it.
    fireEvent.change(screen.getByRole("slider", { name: "Lap" }), { target: { value: "20" } });
    await userEvent.click(await screen.findByRole("button", { name: "Follow replay" }));
    expect(await screen.findByText("Following the replay clock")).toBeInTheDocument();
  });

  it("shows the API's error message when a request fails", async () => {
    stubApi({ ...routes, "/api/sessions": undefined });
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent("Not found.");
    expect(screen.getByText("HISTORICAL REPLAY")).toBeInTheDocument();  // the honesty badge never goes away
  });

  it("lists the pages in a row of their own and keeps the race in every link", async () => {
    stubApi(routes);
    renderApp("/?session=11377&drivers=3,63");

    const nav = await screen.findByRole("navigation", { name: "Pages" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(NAV.map((item) => item.label));
    for (const link of links) {
      expect(link.getAttribute("href")).toContain("session=11377&drivers=3,63");
    }
    expect(nav.className).toContain("overflow-x-auto");
  });
});
