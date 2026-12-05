import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DeltaChip } from "../src/components/ui/DeltaChip";
import { Eyebrow } from "../src/components/ui/Eyebrow";
import { ContrastPanel, Section } from "../src/components/ui/Section";
import { SignalRings } from "../src/components/ui/SignalRings";
import { Stat, StatRow } from "../src/components/ui/Stat";

describe("Section", () => {
  it("is a region named by its level-2 heading, with its number", () => {
    render(<Section index="01" eyebrow="The race now" title="Where everyone stands">x</Section>);
    const region = screen.getByRole("region", { name: "Where everyone stands" });
    expect(screen.getByRole("heading", { level: 2, name: "Where everyone stands" })).toBeInTheDocument();
    expect(region).toHaveTextContent("01");
  });

  it("sets the contrast panel in light text on espresso", () => {
    render(<ContrastPanel title="What the data says">x</ContrastPanel>);
    expect(screen.getByRole("region", { name: "What the data says" }).className).toContain("text-contrast-fg");
  });
});

describe("StatRow", () => {
  it("pairs each label with its value", () => {
    render(<StatRow><Stat value="2.4 s" label="Gap P1–P2" /></StatRow>);
    expect(screen.getByRole("term")).toHaveTextContent("Gap P1–P2");
    expect(screen.getByRole("definition")).toHaveTextContent("2.4 s");
  });
});

describe("DeltaChip", () => {
  it("shows the label, arrow and signed delta, coloured by whether it's better", () => {
    const { rerender } = render(<DeltaChip label="Places" delta="+3" arrow="up" trend="better" />);
    expect(screen.getByText("Places")).toBeInTheDocument();
    expect(screen.getByText("↑")).toBeInTheDocument();
    expect(screen.getByText("+3").className).toContain("text-accent-ink");
    rerender(<DeltaChip delta="−2" arrow="down" trend="worse" />);
    expect(screen.getByText("−2").className).toContain("text-red");
  });
});

describe("SignalRings", () => {
  it("animates only while active, and only for motion-safe users", () => {
    const { container, rerender } = render(<SignalRings active={false} />);
    expect(container.querySelectorAll("[class*='animate']")).toHaveLength(0);
    rerender(<SignalRings active />);
    const circles = container.querySelectorAll("circle");
    expect(circles.length).toBeGreaterThanOrEqual(3);
    for (const c of circles) expect(c.getAttribute("class")).toContain("motion-safe:animate-");
  });
});

describe("Eyebrow", () => {
  it("carries the live signal only in the live tone", () => {
    const { rerender } = render(<Eyebrow tone="live">Live replay</Eyebrow>);
    expect(screen.getByTestId("live-signal")).toBeInTheDocument();
    expect(screen.getByText("Replay playing")).toBeInTheDocument();
    rerender(<Eyebrow>Full race</Eyebrow>);
    expect(screen.queryByTestId("live-signal")).toBeNull();
  });
});
