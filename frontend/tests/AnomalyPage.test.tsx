import { screen, within } from "@testing-library/react";
import { cloneElement, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import * as fx from "./api-fixtures";
import { renderApp, stubApi, type Routes } from "./helpers";

vi.mock("recharts", async (importOriginal) => {
  const recharts = await importOriginal<typeof import("recharts")>();
  return {
    ...recharts,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 800, height: 160 }),
  };
});

const ID = fx.anomaly.anomaly_id;
const routes: Routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  [`/api/anomalies/${ID}`]: fx.anomaly,
  "/api/ai/examples": fx.examplesFan,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};
const card = async (name: string | RegExp) =>
  within((await screen.findByRole("heading", { name })).closest("section")!);

describe("Anomaly page", () => {
  it("explains the anomaly with its values, units and context", async () => {
    stubApi(routes);
    renderApp(`/anomalies/${ID}?persona=engineer`);
    const detail = await card("Speed deficit · VER · Lap 27");
    expect(await detail.findByText(/^VER was 22\.4 km\/h slower/)).toBeInTheDocument();
    const facts = within(detail.getByLabelText("Anomaly facts"));
    expect(facts.getByText("182.4 km/h")).toBeInTheDocument();
    expect(facts.getByText("204.8 km/h")).toBeInTheDocument();
    expect(facts.getByText(/4\.7/)).toBeInTheDocument();
    expect(facts.getByText(/z above 3\.5/)).toBeInTheDocument();
    expect(facts.getByText("Green flag running")).toBeInTheDocument();
    expect(facts.getByText("Turn 3")).toBeInTheDocument();
    expect(facts.getByText("1.65–1.90 km")).toBeInTheDocument();
    expect(detail.getByText("High")).toBeInTheDocument();
    expect(detail.getByRole("button", { name: /^Ask the assistant about/ })).toBeInTheDocument();
  });

  it("links to the lap on the Driver page and back to the list, keeping the query", async () => {
    stubApi(routes);
    renderApp(`/anomalies/${ID}?persona=engineer&sev=high`);
    const link = await screen.findByRole("link", { name: "Open lap 27 on the Driver page" });
    const href = link.getAttribute("href")!;
    expect(href).toMatch(/^\/driver\?/);
    expect(href).toContain("drivers=3");
    expect(href).toContain("lap=27");
    expect(href).toContain("persona=engineer");
    const back = screen.getByRole("link", { name: "All anomalies" });
    expect(back.getAttribute("href")).toBe("/anomalies?persona=engineer&sev=high");
  });

  it("draws the speed against the baseline", async () => {
    stubApi(routes);
    renderApp(`/anomalies/${ID}`);
    const segment = await card("Speed against the baseline");
    expect(await segment.findByRole("figure", { name: "Speed against the baseline: VER on lap 27 over distance" }))
      .toBeInTheDocument();
    expect(segment.queryByRole("button", { name: /^Ask the assistant/ })).toBeNull();
  });

  it("says a whole-lap anomaly has no speed trace", async () => {
    stubApi({ ...routes, [`/api/anomalies/${ID}`]: { ...fx.anomaly, context: { ...fx.anomaly.context, segment: undefined } } });
    renderApp(`/anomalies/${ID}`);
    expect(await screen.findByText("This anomaly type has no speed trace; it's measured over the whole lap."))
      .toBeInTheDocument();
  });

  it("says the anomaly is gone, with no retry", async () => {
    stubApi({
      ...routes,
      [`/api/anomalies/${ID}`]: () => Promise.resolve(new Response(JSON.stringify(
        { error: { code: "not_found", message: "Anomaly not found.", details: null } }), { status: 404 })),
    });
    renderApp(`/anomalies/${ID}`);
    expect(await screen.findByText("This anomaly no longer exists. Results are replaced when detection runs again."))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.getByRole("link", { name: "All anomalies" })).toBeInTheDocument();
  });
});

describe("Anomaly page in live mode", () => {
  it("locks an anomaly from a lap after the one on screen", async () => {
    // A shared link to the lap-27 anomaly, opened while the race is at lap 9.
    stubApi({ ...routes, "/api/sessions/11377/state": { ...fx.raceState30, lap: 9 } });
    renderApp(`/anomalies/${ID}`);

    expect(await screen.findByText("Revealed at the chequered flag")).toBeInTheDocument();
    expect(screen.queryByText(/^VER was 22\.4 km\/h slower/)).toBeNull();
  });

  it("shows it once the race has reached its lap", async () => {
    stubApi(routes);  // lap 30
    renderApp(`/anomalies/${ID}`);

    const detail = await card("Speed deficit · VER · Lap 27");
    expect(await detail.findByText(/^VER was 22\.4 km\/h slower/)).toBeInTheDocument();
    expect(screen.queryByText("Revealed at the chequered flag")).toBeNull();
  });
});
