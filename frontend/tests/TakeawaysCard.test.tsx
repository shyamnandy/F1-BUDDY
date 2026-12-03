import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi } from "./helpers";

// The full race view: in Live mode before the flag this card is locked (tests/FanCards.test.tsx).
const FULL = "/?view=full";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/takeaways": fx.takeawaysFan,
  "/api/sessions/11377/results": fx.results,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

describe("TakeawaysCard", () => {
  it("lists the fan takeaways and moves the race to a takeaway's lap", async () => {
    const { calls } = stubApi(routes);
    renderApp(FULL, <LocationProbe />);

    await userEvent.click(await screen.findByRole("button", { name: /Two Safety Car/ }));

    expect(screen.getByTestId("location")).toHaveTextContent("lap=31");
    expect(calls).toContain("/api/sessions/11377/takeaways?persona=fan");
    expect(screen.getAllByRole("button", { name: /Safety Car|won by|fastest lap/ }).length).toBeGreaterThanOrEqual(3);
  });

  it("labels each takeaway's source", async () => {
    stubApi(routes);
    renderApp(FULL);

    const winner = await screen.findByRole("button", { name: /George Russell won by 0.196 s/ });
    expect(within(winner).getByText("Official")).toBeInTheDocument();
    const gain = screen.getByRole("button", { name: /Kimi Antonelli gained 12 places/ });
    expect(within(gain).getByText("Derived from lap times")).toBeInTheDocument();
  });

  it("says when the takeaways can't be loaded", async () => {
    stubApi({ ...routes, "/api/sessions/11377/takeaways": undefined });
    renderApp(FULL);
    const card = await screen.findByRole("region", { name: "Key takeaways" });
    expect(await within(card).findByRole("alert")).toBeInTheDocument();
  });
});
