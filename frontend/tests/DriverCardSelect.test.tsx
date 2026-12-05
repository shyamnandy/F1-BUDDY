import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DriverCardSelect, TINT, teamTones } from "../src/components/race/DriverCardSelect";
import { CARD_SURFACE, contrast, mix } from "../src/utils/colour";
import * as fx from "./api-fixtures";
import { choose } from "./helpers";

describe("teamTones", () => {
  it("keeps the team colour at 3:1 or more against the tinted card in both themes", () => {
    // The card is tinted 34% by the team colour where the acronym sits; the acronym must still read on it.
    expect(TINT).toBe(0.34);
    const cyan = "#27F4D2";  // Mercedes: the light card's worst case, a bright colour on a light card
    expect(contrast(teamTones(cyan).light, mix(cyan, CARD_SURFACE.light, TINT))).toBeGreaterThanOrEqual(3);
    const navy = "#0A1E5A";  // the dark card's worst case, a dark colour on a dark card
    expect(contrast(teamTones(navy).dark, mix(navy, CARD_SURFACE.dark, TINT))).toBeGreaterThanOrEqual(3);
  });
});

describe("DriverCardSelect", () => {
  it("calls back with the chosen car", async () => {
    const onChange = vi.fn();
    render(<DriverCardSelect roster={fx.drivers} value={3} onChange={onChange} label="Driver" />);

    await choose(screen.getByRole("combobox", { name: "Driver" }), "63 RUS");
    expect(onChange).toHaveBeenCalledWith(63);
  });

  it("shows the first name, the surname large and the team", () => {
    render(<DriverCardSelect roster={fx.drivers} value={63} onChange={() => {}} label="Driver" />);

    expect(screen.getByText("George")).toBeInTheDocument();
    expect(screen.getByText("Russell")).toBeInTheDocument();
    expect(screen.getByText("Mercedes")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Driver" })).toHaveTextContent("63 RUS");
  });

  it("leaves out the excluded car", async () => {
    render(<DriverCardSelect roster={fx.drivers} value={3} onChange={() => {}} label="Driver B" exclude={63} />);

    await userEvent.click(screen.getByRole("combobox", { name: "Driver B" }));
    const list = await screen.findByRole("listbox");
    expect(within(list).queryByRole("option", { name: "63 RUS" })).toBeNull();
    expect(within(list).getByRole("option", { name: "3 VER" })).toBeInTheDocument();
  });

  it("asks for a driver when none is chosen", () => {
    render(<DriverCardSelect roster={fx.drivers} onChange={() => {}} label="Driver" />);

    expect(screen.getByRole("combobox", { name: "Driver" })).toHaveTextContent("Pick a car");
    expect(screen.getByText("Choose a driver")).toBeInTheDocument();
  });
});
