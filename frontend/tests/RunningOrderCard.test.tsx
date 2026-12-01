import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "../src/api/client";
import type { RaceState } from "../src/api/types";
import { RunningOrderCard } from "../src/components/race/RunningOrderCard";
import * as fx from "./api-fixtures";

// PIA and VER have pitted here, so the Stops column shows each wording.
const pitted: RaceState = {
  ...fx.raceState30,
  order: fx.raceState30.order.map((row) =>
    row.acronym === "PIA" ? { ...row, stops: 1 } : row.acronym === "VER" ? { ...row, stops: 2 } : row),
};

function renderCard(state: RaceState | undefined = fx.raceState30, selected: number[] = []) {
  const onToggleDriver = vi.fn();
  const view = render(
    <RunningOrderCard state={state} loading={false} error={null} selected={selected}
      onToggleDriver={onToggleDriver} />,
  );
  return { ...view, onToggleDriver };
}

const table = () => screen.getByRole("table", { name: "Running order at lap 30" });
const bodyRows = () => within(table()).getAllByRole("row").slice(1);  // the first row holds the column headers
const rowOf = (acronym: string) => bodyRows().find((row) => within(row).queryByText(acronym))!;

describe("RunningOrderCard", () => {
  it("lists the order with team colour, tyre, stops and gaps", () => {
    renderCard(pitted);

    expect(screen.getByRole("heading", { name: "Running order" })).toBeInTheDocument();
    expect(screen.getByText("Lap 30 of 51")).toBeInTheDocument();
    const headers = within(table()).getAllByRole("columnheader").map((th) => th.textContent);
    expect(headers).toEqual(["Pos", "Driver", "Tyre", "Stops", "Gap"]);

    const text = bodyRows().map((row) => row.textContent);
    expect(text[0]).toMatch(/^1.*RUS.*Mercedes.*—.*Leader$/);
    expect(text[1]).toMatch(/^2.*PIA.*McLaren.*1 stop.*\+11\.548$/);
    expect(text[2]).toMatch(/^3.*VER.*2 stops.*\+12\.625$/);
    expect(text[3]).toMatch(/^20.*ALB.*OUT$/);

    expect(screen.getByLabelText("Medium tyre, 32 laps old")).toBeInTheDocument();
    expect(within(rowOf("PIA")).getByLabelText("Soft tyre, 30 laps old")).toBeInTheDocument();
    // The team-colour bar is the row's first decorative mark.
    expect(rowOf("RUS").querySelector("[aria-hidden='true']")).toHaveStyle({ backgroundColor: "#00D7B6" });
  });

  it("labels the order as derived from lap times", () => {
    renderCard();

    const badge = screen.getByText("Derived from lap times");
    expect(badge).toHaveAttribute("title", expect.stringContaining("penalties"));
  });

  it("selects a driver from the table", async () => {
    const { onToggleDriver, rerender } = renderCard();

    const ver = screen.getByRole("button", { name: "Select VER" });
    expect(ver).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(ver);
    expect(onToggleDriver).toHaveBeenCalledWith(3);

    rerender(
      <RunningOrderCard state={fx.raceState30} loading={false} error={null} selected={[3]}
        onToggleDriver={onToggleDriver} />,
    );
    expect(screen.getByRole("button", { name: "Select VER" })).toHaveAttribute("aria-pressed", "true");
    expect(rowOf("VER")).toHaveAttribute("data-selected");
    expect(rowOf("RUS")).not.toHaveAttribute("data-selected");
  });

  it("marks a selected row with more than its tint", () => {
    // The tint alone is about 1.2:1; the selection needs a mark that holds 3:1 (--fg on the card, both themes).
    renderCard(fx.raceState30, [3]);

    const indicator = "shadow-[inset_3px_0_0_var(--fg)]";
    expect(rowOf("VER").querySelector("td")).toHaveClass(indicator);
    expect(rowOf("RUS").querySelector("td")).not.toHaveClass(indicator);
  });

  it("explains an empty order", () => {
    // Review Focus 2: a replay that has just started answers lap 0 with no order yet.
    const justStarted: RaceState = { ...fx.raceState30, lap: 0, order: [], fastest_lap: null };
    renderCard(justStarted);

    expect(screen.getByText("No completed laps yet at this moment.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/fastest lap so far/i)).toBeNull();
  });

  it("shows the fastest lap so far", () => {
    renderCard();

    expect(screen.getByText("Fastest lap so far: RUS, lap 30, 1:46.937")).toBeInTheDocument();
  });

  it("shows a skeleton while loading and the API's message on an error", () => {
    const onToggleDriver = vi.fn();
    const { rerender } = render(
      <RunningOrderCard state={undefined} loading error={null} selected={[]} onToggleDriver={onToggleDriver} />,
    );
    expect(screen.getByRole("status", { name: "Loading the running order" })).toBeInTheDocument();

    rerender(
      <RunningOrderCard state={undefined} loading={false} error={new ApiError(404, "not_found", "No such session.")}
        selected={[]} onToggleDriver={onToggleDriver} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("No such session.");
  });
});
