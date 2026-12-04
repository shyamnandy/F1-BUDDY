import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DriverCardSelect, teamTones } from "../src/components/race/DriverCardSelect";
import { contrast } from "../src/utils/colour";
import * as fx from "./api-fixtures";
import { choose } from "./helpers";

describe("teamTones", () => {
  it("keeps the team colour at 3:1 or more against the tinted card in both themes", () => {
    // Mercedes' cyan on the light card with its 22% tint was about 2.8:1 when measured against plain white.
    const tones = teamTones("#27F4D2");
    expect(contrast(tones.light, "#D0FDF5")).toBeGreaterThanOrEqual(3);  // 22% #27F4D2 over #FFFFFF
    const navy = teamTones("#0A1E5A");
    expect(contrast(navy.dark, "#131A2D")).toBeGreaterThanOrEqual(3);  // 22% #0A1E5A over #151920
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
