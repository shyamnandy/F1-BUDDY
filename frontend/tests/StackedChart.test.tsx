import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cloneElement, type ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { DASH } from "../src/components/overview/emphasis";
import { labelledMarkers, sampleIndices, StackedChart, type ChartPanel } from "../src/components/charts/StackedChart";
import { PreferencesProvider } from "../src/state/preferences";

vi.mock("recharts", async (importOriginal) => {
  const recharts = await importOriginal<typeof import("recharts")>();
  return {
    ...recharts,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 800, height: 160 }),
  };
});

const x = Array.from({ length: 200 }, (_, i) => i * 25);
const panels = (values: (number | null)[]): ChartPanel[] => [
  { id: "speed", label: "Speed", unit: "km/h", height: 160, series: [
    { key: "a", label: "VER", colour: "#3671C6", values },
    { key: "b", label: "LEC", colour: "#E8002D", dashed: true, values: x.map((d) => d / 20) },
  ] },
  { id: "throttle", label: "Throttle", unit: "%", height: 100, step: true, domain: [0, 100],
    series: [{ key: "a", label: "VER", colour: "#3671C6", values: x.map(() => 80) }] },
];

function chart(values: (number | null)[], tableRows?: number) {
  return render(
    <MemoryRouter><PreferencesProvider>
      <StackedChart label="Speed and throttle, VER lap 12" x={x} xUnit="m" panels={panels(values)}
        markers={[{ at: 1000, label: "T3" }]} tableRows={tableRows} />
    </PreferencesProvider></MemoryRouter>,
  );
}

describe("StackedChart", () => {
  it("renders a figure with the given name and one chart per panel", () => {
    const { container } = chart(x.map((d) => d / 10));
    expect(screen.getByRole("figure", { name: "Speed and throttle, VER lap 12" })).toBeInTheDocument();
    expect(container.querySelectorAll(".recharts-wrapper")).toHaveLength(2);
  });

  it("shows at most tableRows rows in the table", async () => {
    chart(x.map((d) => d / 10), 20);
    await userEvent.click(screen.getByText("Show as table"));
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows.length - 1).toBeLessThanOrEqual(20);
    expect(rows.length - 1).toBeGreaterThan(10);
  });

  it("shows a missing value as a dash", async () => {
    chart(x.map((_, i) => (i === 0 ? null : 50)), 60);
    await userEvent.click(screen.getByText("Show as table"));
    const first = within(screen.getByRole("table")).getAllByRole("row")[1];
    expect(within(first).getAllByRole("cell")[0]).toHaveTextContent("—");
  });

  it("draws the legend's dashed key with the same dash as the line", () => {
    const { container } = chart(x.map((d) => d / 10));
    const keys = [...container.querySelectorAll('svg[width="18"] line')];
    expect(keys.map((l) => l.getAttribute("stroke-dasharray"))).toEqual([null, DASH, null]);  // VER, LEC, VER
    const lines = [...container.querySelectorAll("path.recharts-line-curve")];
    expect(lines.map((l) => l.getAttribute("stroke-dasharray")).filter(Boolean)).toEqual([DASH]);
  });
});

describe("sampleIndices", () => {
  it("keeps every index when they fit, and spreads an even sample otherwise", () => {
    expect(sampleIndices(3, 5)).toEqual([0, 1, 2]);
    const sample = sampleIndices(100, 10);
    expect(sample).toHaveLength(10);
    expect(sample[0]).toBe(0);
    expect(sample[9]).toBe(99);
  });

  it("never returns NaN for a maximum under two", () => {
    expect(sampleIndices(10, 1)).toEqual([0]);
    expect(sampleIndices(10, 0)).toEqual([]);
    expect(sampleIndices(0, 1)).toEqual([]);
  });
});

describe("labelledMarkers", () => {
  const turns = Array.from({ length: 10 }, (_, i) => ({ at: i * 100, label: `Turn ${i + 1}` }));

  it("keeps every label when each has room", () => {
    expect(labelledMarkers(turns, 900, 900)).toHaveLength(10);  // 100 px apart
  });

  it("drops a label that is closer than the gap to the last kept one", () => {
    const kept = labelledMarkers(turns, 900, 300, 56);  // 33 px apart: every second label (66 px) survives
    expect(kept.map((m) => m.label)).toEqual(["Turn 1", "Turn 3", "Turn 5", "Turn 7", "Turn 9"]);
  });

  it("works from unsorted markers and tolerates an unmeasured plot", () => {
    expect(labelledMarkers([turns[3], turns[0]], 900, 900).map((m) => m.label)).toEqual(["Turn 1", "Turn 4"]);
    expect(labelledMarkers(turns, 0, 0)).toHaveLength(1);
  });

  it("still draws every marker line when it thins the labels", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ at: 500 + i * 20, label: `T${i + 1}` }));
    const { container } = render(
      <MemoryRouter><PreferencesProvider>
        <StackedChart label="Dense" x={x} xUnit="m" panels={panels(x.map((d) => d / 10))} markers={many} />
      </PreferencesProvider></MemoryRouter>,
    );
    expect(container.querySelectorAll("line.recharts-reference-line-line")).toHaveLength(12);
    expect(container.querySelectorAll(".recharts-reference-line .recharts-label").length).toBeLessThan(12);
  });
});
