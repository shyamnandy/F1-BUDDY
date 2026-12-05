import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CONNECTION_HINT } from "../src/components/ui/ErrorState";
import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
const apiError = (status: number, code: string, message: string) =>
  json({ error: { code, message, details: null } }, status);

const TOKEN = "tok-secret";
const LOGIN = { access_token: TOKEN, token_type: "bearer", expires_in: 14 * 60 };

const baseRoutes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
  "/api/anomalies": fx.anomalyList,
  "POST /api/auth/login": LOGIN,
};

/** Signs in through the form, as every visit to the page must (the token lives in memory only). */
const signIn = async () => {
  const login = await card("Admin sign-in");
  await userEvent.type(login.getByLabelText("Admin password"), "right");
  fireEvent.click(login.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Replay control" });
};
const card = async (name: string) => within((await screen.findByRole("heading", { name })).closest("section")!);

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});
const fakeClock = () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
};
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe("Admin page: signing in", () => {
  it("shows the form, and a wrong password says so and clears the field", async () => {
    stubApi({ ...baseRoutes, "POST /api/auth/login": () => apiError(401, "invalid_credentials", "Wrong password.") });
    renderApp("/admin");
    const login = await card("Admin sign-in");
    expect(login.getByText(/Admin controls start and stop replays/)).toBeInTheDocument();
    const field = login.getByLabelText("Admin password");
    expect(field).toHaveAttribute("autocomplete", "current-password");
    await userEvent.type(field, "nope");
    await userEvent.click(login.getByRole("button", { name: "Sign in" }));
    expect(await login.findByText("Wrong password.")).toBeInTheDocument();
    expect(login.getByLabelText("Admin password")).toHaveValue("");
  });

  it("opens the controls after a good password, and keeps the token out of storage", async () => {
    stubApi({ ...baseRoutes,
      "POST /api/auth/login": { access_token: TOKEN, token_type: "bearer", expires_in: 900 } });
    renderApp("/admin");
    const login = await card("Admin sign-in");
    await userEvent.type(login.getByLabelText("Admin password"), "right");
    await userEvent.click(login.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: "Replay control" })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.length).toBe(0);
    expect(screen.getByText(/Signed in · expires in 15 min/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Admin sign-in" })).toBeInTheDocument();
  });

  it("asks for the password again after leaving the page and coming back", async () => {
    stubApi(baseRoutes);
    renderApp("/admin");
    await signIn();

    // Replay and Admin sit in the top bar's Pipeline menu.
    await userEvent.click(screen.getByRole("button", { name: "Pipeline" }));
    await userEvent.click(screen.getByRole("link", { name: "Replay" }));
    await screen.findByRole("heading", { name: "Replay status" });
    await userEvent.click(screen.getByRole("button", { name: "Pipeline" }));
    await userEvent.click(screen.getByRole("link", { name: "Admin" }));

    expect(await screen.findByRole("heading", { name: "Admin sign-in" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Replay control" })).toBeNull();
  });

  it("asks for a sign-in again when an admin call is refused", async () => {
    stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": () => apiError(401, "unauthorized", "Expired.") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await userEvent.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await screen.findByText("Your sign-in expired. Sign in again.")).toBeInTheDocument();
    expect(screen.getByLabelText("Admin password")).toBeInTheDocument();
  });
});

describe("Admin page: replay control", () => {
  it("disables every replay button while the producer is offline", async () => {
    stubApi({ ...baseRoutes, "/api/replay/status": { ...fx.replayStatus,
      producer: { alive: false, age_s: 90, state: null, active_replay_id: null } } });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    expect(await control.findByText(/Producer offline: replay controls are disabled until it's back\./))
      .toBeInTheDocument();
    for (const name of ["Start replay", "Pause", "Resume", "Stop"]) {
      expect(control.getByRole("button", { name })).toBeDisabled();
    }
  });

  it("replay control says why it can't check the producer", async () => {
    stubApi({ ...baseRoutes, "/api/replay/status": () => apiError(500, "internal_error", "Replay status unavailable.") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    expect(await control.findByText("Replay status unavailable.")).toBeInTheDocument();
    expect(control.queryByText("Checking the producer…")).toBeNull();
    expect(control.getByRole("button", { name: "Start replay" })).toBeDisabled();
  });

  it("replay control shows the connection hint when the status can't be reached", async () => {
    stubApi({ ...baseRoutes, "/api/replay/status": () => Promise.reject(new TypeError("Failed to fetch")) });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    expect(await control.findByText(CONNECTION_HINT)).toBeInTheDocument();
    expect(control.queryByText("Checking the producer…")).toBeNull();
    expect(control.getByRole("button", { name: "Start replay" })).toBeDisabled();
  });

  it("enables only the buttons the run allows", async () => {
    stubApi({ ...baseRoutes, "/api/replay/status": fx.replayStatusRunning });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await waitFor(() => expect(control.getByRole("button", { name: "Pause" })).toBeEnabled());
    expect(control.getByRole("button", { name: "Stop" })).toBeEnabled();
    expect(control.getByRole("button", { name: "Resume" })).toBeDisabled();
    expect(control.getByRole("button", { name: "Start replay" })).toBeDisabled();
  });

  it("starts a replay with the token and follows the command to accepted", async () => {
    const user = fakeClock();
    let polls = 0;
    const { posted, headers, calls } = stubApi({ ...baseRoutes,
      "POST /api/admin/producer/commands": () => json({ command_id: 7, command: "start", status: "pending" }, 202),
      "/api/admin/producer/commands/7": () => {
        polls += 1;
        return json({ command_id: 7, command: "start", args: {}, status: polls < 2 ? "pending" : "accepted",
          result: polls < 2 ? null : { effective_speed: 1 }, error: null, created_at: "2026-12-02T10:00:00Z",
          finished_at: null });
      } });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await user.click(await control.findByRole("button", { name: "Start replay" }));
    expect(posted).toContainEqual({ command: "start", args: { session_key: 11377, mode: "paced", speed: 1 } });
    const at = calls.indexOf("POST /api/admin/producer/commands");
    expect(headers[at].authorization).toBe(`Bearer ${TOKEN}`);
    expect(await control.findByText(/Start · pending/)).toBeInTheDocument();
    await tick(1000);
    expect(await control.findByText(/Start · accepted ×1\.0/)).toBeInTheDocument();
  });

  it("shows why a command was rejected", async () => {
    const user = fakeClock();
    stubApi({ ...baseRoutes,
      "POST /api/admin/producer/commands": () => json({ command_id: 8, command: "start", status: "pending" }, 202),
      "/api/admin/producer/commands/8": () => json({ command_id: 8, command: "start", args: {}, status: "rejected",
        result: null, error: "a replay is already active", created_at: "2026-12-02T10:00:00Z",
        finished_at: "2026-12-02T10:00:01Z" }) });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await user.click(await control.findByRole("button", { name: "Start replay" }));
    await tick(1000);
    expect(await control.findByText(/rejected: a replay is already active/)).toBeInTheDocument();
  });

  it("says so when the producer can't take the command", async () => {
    stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": () =>
      apiError(503, "producer_offline", "The producer is offline, so it can't take commands.") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await userEvent.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await control.findByText("The producer is offline, so it can't take commands.")).toBeInTheDocument();
  });

  it("sends the chosen mode and drivers, and no speed for a backfill", async () => {
    const { posted } = stubApi({ ...baseRoutes,
      "POST /api/admin/producer/commands": () => json({ command_id: 9, command: "start", status: "pending" }, 202) });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await userEvent.click(await control.findByRole("radio", { name: "Backfill" }));
    expect(control.queryByLabelText("Speed")).not.toBeInTheDocument();
    await userEvent.click(control.getByRole("radio", { name: "Only:" }));
    await userEvent.click(await control.findByRole("button", { name: "VER" }));
    await userEvent.click(control.getByRole("button", { name: "Start replay" }));
    expect(posted).toContainEqual({ command: "start", args: { session_key: 11377, mode: "backfill", drivers: [3] } });
  });
});

const queued = (id: number, name = "start") => () => json({ command_id: id, command: name, status: "pending" }, 202);
const answer = (id: number, status: string, extra: Record<string, unknown> = {}) => () =>
  json({ command_id: id, command: "start", args: {}, status, result: null, error: null,
    created_at: "2026-12-02T10:00:00Z", finished_at: null, ...extra });

describe("Admin page: command follow-up", () => {
  it("shows an API error from the status poll and stops polling", async () => {
    const user = fakeClock();
    const { calls } = stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": queued(10),
      "/api/admin/producer/commands/10": () => apiError(404, "not_found", "No such command.") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await user.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await control.findByText(/Start · No such command\./)).toBeInTheDocument();
    const polls = () => calls.filter((c) => c.startsWith("/api/admin/producer/commands/10")).length;
    const before = polls();
    await tick(1300);
    expect(polls()).toBe(before);
    expect(control.queryByText(/No answer from the producer/)).not.toBeInTheDocument();
  });

  it("shows a poll error that follows a pending answer, not 'No answer from the producer'", async () => {
    const user = fakeClock();
    let polls = 0;
    stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": queued(13),
      "/api/admin/producer/commands/13": () => {
        polls += 1;
        return polls < 2 ? answer(13, "pending")() : apiError(500, "internal_error", "The database is busy.");
      } });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await user.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await control.findByText(/Start · pending/)).toBeInTheDocument();
    await tick(1000);
    expect(await control.findByText(/Start · The database is busy\./)).toBeInTheDocument();
    expect(control.queryByText(/No answer from the producer/)).not.toBeInTheDocument();
  });

  it("says the API couldn't be reached when the poll fails to connect", async () => {
    stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": queued(11),
      "/api/admin/producer/commands/11": () => Promise.reject(new TypeError("Failed to fetch")) });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await userEvent.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await control.findByText(/Couldn't reach the API to check this command\./)).toBeInTheDocument();
  });

  it("signs out when the status poll is refused", async () => {
    stubApi({ ...baseRoutes, "POST /api/admin/producer/commands": queued(12),
      "/api/admin/producer/commands/12": () => apiError(401, "unauthorized", "Expired.") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    await userEvent.click(await control.findByRole("button", { name: "Start replay" }));
    expect(await screen.findByText("Your sign-in expired. Sign in again.")).toBeInTheDocument();
    expect(screen.getByLabelText("Admin password")).toBeInTheDocument();
  });

  it("posts Pause for a running replay and refreshes the replay status once it is accepted", async () => {
    const { posted, calls } = stubApi({ ...baseRoutes, "/api/replay/status": fx.replayStatusRunning,
      "POST /api/admin/producer/commands": queued(13, "pause"),
      "/api/admin/producer/commands/13": answer(13, "accepted") });
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    const pause = await control.findByRole("button", { name: "Pause" });
    await waitFor(() => expect(pause).toBeEnabled());
    const statusCalls = () => calls.filter((c) => c === "/api/replay/status").length;
    const beforeClick = statusCalls();
    await userEvent.click(pause);
    expect(posted).toContainEqual({ command: "pause", args: {} });
    expect(await control.findByText(/Pause · accepted/)).toBeInTheDocument();
    // One refetch when the command is sent and another when the producer accepts it.
    await waitFor(() => expect(statusCalls()).toBeGreaterThanOrEqual(beforeClick + 2));
  });

  it("accepts a speed from 0.1 to 100 only", async () => {
    stubApi(baseRoutes);
    renderApp("/admin");
    await signIn();
    const control = await card("Replay control");
    const speed = await control.findByLabelText("Speed");
    const start = control.getByRole("button", { name: "Start replay" });
    await waitFor(() => expect(start).toBeEnabled());
    for (const bad of ["0", "0.05", "100.5"]) {
      await userEvent.clear(speed);
      await userEvent.type(speed, bad);
      expect(start).toBeDisabled();
      expect(control.getByText("Speed must be from 0.1 to 100.")).toBeInTheDocument();
    }
    for (const good of ["0.1", "100"]) {
      await userEvent.clear(speed);
      await userEvent.type(speed, good);
      expect(start).toBeEnabled();
    }
  });
});

describe("Admin page: anomaly detection", () => {
  it("runs detection for the session and shows a 409 as already running", async () => {
    const { posted } = stubApi({ ...baseRoutes, "POST /api/admin/anomalies/run": () =>
      apiError(409, "detection_running", "Detection is already running for this session.") });
    renderApp("/admin");
    await signIn();
    const detection = await card("Anomaly detection");
    expect(await detection.findByText(/Detection run 1 Dec 2026/)).toBeInTheDocument();
    await userEvent.click(detection.getByRole("button", { name: "Run detection for 2026 Baku · Race" }));
    expect(posted).toContainEqual({ session_key: 11377 });
    expect(await detection.findByText("A detection run is already in progress.")).toBeInTheDocument();
  });

  it("disables the button while a run is in progress", async () => {
    stubApi({ ...baseRoutes, "/api/anomalies": { ...fx.anomalyList,
      latest_run: { ...fx.anomalyList.latest_run!, status: "RUNNING" } } });
    renderApp("/admin");
    await signIn();
    const detection = await card("Anomaly detection");
    expect(await detection.findByRole("button", { name: /Run detection for/ })).toBeDisabled();
  });

  it("says when the latest run can't be checked and keeps the button off", async () => {
    stubApi({ ...baseRoutes, "/api/anomalies": () => apiError(500, "internal", "Detection data is unavailable.") });
    renderApp("/admin");
    await signIn();
    const detection = await card("Anomaly detection");
    expect(await detection.findByText(/Detection data is unavailable\./)).toBeInTheDocument();
    expect(detection.getByRole("button", { name: /Run detection for/ })).toBeDisabled();
  });
});
