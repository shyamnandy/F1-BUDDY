import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import * as fx from "./api-fixtures";
import { LocationProbe, renderApp, stubApi } from "./helpers";

const routes = {
  "/api/sessions": fx.sessions,
  "/api/sessions/11377": fx.sessionDetail,
  "/api/sessions/11377/state": fx.raceState30,
  "/api/sessions/11377/drivers": fx.drivers,
  "/api/sessions/11377/pace": fx.pace,
  "/health": fx.health,
  "/api/replay/status": fx.replayStatus,
};

const picker = async () => within((await screen.findByRole("heading", { name: "Choose a driver" })).closest("section")!);

describe("DriverPicker", () => {
  it("lists the roster with each car's acronym and full name", async () => {
    stubApi(routes);
    renderApp("/driver");
    const card = await picker();
    expect(await card.findByRole("button", { name: /VER/ })).toHaveTextContent("Max VERSTAPPEN");
    expect(card.getByRole("button", { name: /RUS/ })).toHaveAttribute("aria-pressed", "false");
    expect(card.getByText("Pick a car here or in the header's driver menu.")).toBeInTheDocument();
  });

  it("puts the chosen car in the link", async () => {
    stubApi(routes);
    renderApp("/driver", <LocationProbe />);
    await userEvent.click(await (await picker()).findByRole("button", { name: /RUS/ }));
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=63");
  });

  it("replaces a car that isn't in the session instead of keeping it first", async () => {
    stubApi(routes);
    renderApp("/driver?drivers=99", <LocationProbe />);
    expect(await screen.findByText("Car 99 isn't in this session. Pick another.")).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: /VER/ }));
    expect(screen.getByTestId("location")).toHaveTextContent("drivers=3");
    expect(screen.getByTestId("location")).not.toHaveTextContent("99");
  });
});
