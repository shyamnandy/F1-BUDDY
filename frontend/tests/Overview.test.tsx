import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import App from "../src/App";
import { formatLapTime } from "../src/utils/format";
import * as fx from "./api-fixtures";

type Routes = Record<string, unknown | (() => Promise<Response>)>;

/** Stubs fetch: each API path (without query string) answers with its fixture as JSON. */
function stubApi(routes: Routes) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    calls.push(url.pathname + url.search);
    const answer = routes[url.pathname];
    if (typeof answer === "function") return (answer as () => Promise<Response>)();
    if (answer === undefined) {
      return new Response(JSON.stringify({ error: { code: "not_found", message: "Not found.", details: null } }), { status: 404 });
    }
    return new Response(JSON.stringify(answer), { status: 200, headers: { "Content-Type": "application/json" } });
  }));
  return calls;
}

const allRoutes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/laps": fx.laps,
  "/api/telemetry": fx.telemetry,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Overview page", () => {
  it("lists the sessions in the database and picks the newest", async () => {
    stubApi(allRoutes);
    renderApp();

    const picker = await screen.findByRole("combobox", { name: /session/i });
    expect(await within(picker).findByRole("option", { name: /2026 Baku · Race/ })).toBeInTheDocument();
    expect(picker).toHaveValue("11377");
  });

  it("draws the speed trace for the chosen driver and lap", async () => {
    const calls = stubApi(allRoutes);
    renderApp();

    await userEvent.selectOptions(await screen.findByRole("combobox", { name: /driver/i }), "3");
    await userEvent.selectOptions(await screen.findByRole("combobox", { name: /lap/i }), "28");

    const chart = await screen.findByRole("figure", { name: /speed.*VER.*lap 28/i });
    expect(chart).toBeInTheDocument();
    expect(await screen.findByText(/3 samples/)).toBeInTheDocument();
    expect(calls).toContain("/api/telemetry?session_key=11377&driver_number=3&lap_number=28");
  });

  it("shows the state of every part of the pipeline", async () => {
    stubApi(allRoutes);
    renderApp();

    const status = await screen.findByRole("region", { name: /pipeline status/i });
    expect(await within(status).findByText(/consumer/i)).toBeInTheDocument();
    expect(await within(status).findByText(/5,909 events persisted/i)).toBeInTheDocument();
    expect(within(status).getAllByText(/online/i).length).toBeGreaterThanOrEqual(2);
  });

  it("tells a database outage (API answers 503) apart from an unreachable API", async () => {
    stubApi({
      ...allRoutes,
      "/health": async () => new Response(JSON.stringify({ status: "down", db: "down" }), { status: 503 }),
    });
    renderApp();
    const status = await screen.findByRole("region", { name: /pipeline status/i });
    expect(await within(status).findByText("Down")).toBeInTheDocument();
    expect(within(status).getByText("API").nextElementSibling).toHaveTextContent("Online");
  });

  it("reports the API as unreachable when the request itself fails", async () => {
    stubApi({ ...allRoutes, "/health": async () => { throw new TypeError("Failed to fetch"); } });
    renderApp();
    const status = await screen.findByRole("region", { name: /pipeline status/i });
    expect(await within(status).findByText("Unreachable")).toBeInTheDocument();
  });

  it("explains a slow first response as the free backend waking up", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    stubApi({ ...allRoutes, "/health": () => new Promise<Response>(() => {}) });
    renderApp();

    await act(async () => { vi.advanceTimersByTime(4000); });

    expect(screen.getByText(/waking up the backend/i)).toBeInTheDocument();
  });

  it("shows the API's error message when a request fails", async () => {
    stubApi({ ...allRoutes, "/api/sessions": undefined });
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(/not found/i);
  });
});

describe("formatLapTime", () => {
  it.each([[107.37, "1:47.370"], [59.9, "0:59.900"], [null, "—"]])("formats %s as %s", (seconds, text) => {
    expect(formatLapTime(seconds)).toBe(text);
  });
});
