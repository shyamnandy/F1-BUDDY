import { render } from "@testing-library/react";
import { cloneElement, type ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import type { Telemetry } from "../src/api/types";
import { SpeedChart } from "../src/components/SpeedChart";
import { PreferencesProvider } from "../src/state/preferences";
import { CARD_SURFACE, contrast } from "../src/utils/colour";
import * as fx from "./api-fixtures";

// jsdom has no layout, so ResponsiveContainer measures 0×0 and draws nothing: give the chart a fixed size instead.
vi.mock("recharts", async (importOriginal) => {
  const recharts = await importOriginal<typeof import("recharts")>();
  return {
    ...recharts,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 800, height: 320 }),
  };
});

/** The stroke of the speed line as drawn on the given theme's card. */
function strokeOn(theme: "light" | "dark", colour: string) {
  const { container, unmount } = render(
    <MemoryRouter initialEntries={[`/?theme=${theme}`]}>
      <PreferencesProvider>
        <SpeedChart telemetry={fx.telemetry as Telemetry} driverLabel="RUS" colour={colour} />
      </PreferencesProvider>
    </MemoryRouter>,
  );
  const stroke = container.querySelector(".recharts-line-curve")?.getAttribute("stroke");
  unmount();
  return stroke;
}

describe("SpeedChart", () => {
  it("draws a team colour too light for the white card darker, until the line holds 3:1", () => {
    const stroke = strokeOn("light", "#00D7B6");  // Mercedes teal, 1.84:1 on white

    expect(stroke).toBeDefined();
    expect(stroke).not.toBe("#00D7B6");
    expect(contrast(stroke!, CARD_SURFACE.light)).toBeGreaterThanOrEqual(3);
  });

  it("keeps the team colour wherever it already reads", () => {
    expect(strokeOn("dark", "#00D7B6")).toBe("#00D7B6");
    expect(strokeOn("light", "#4781D7")).toBe("#4781D7");  // Red Bull, 3.9:1 on white
  });
});
