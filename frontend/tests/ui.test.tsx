import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "../src/api/client";
import { DriverChip } from "../src/components/race/DriverChip";
import { TyreIcon } from "../src/components/race/TyreIcon";
import { Badge } from "../src/components/ui/Badge";
import { Card } from "../src/components/ui/Card";
import { Cell } from "../src/components/ui/Cell";
import { EmptyState } from "../src/components/ui/EmptyState";
import { ErrorState, retryFor } from "../src/components/ui/ErrorState";
import { SegmentedControl } from "../src/components/ui/SegmentedControl";
import { Select } from "../src/components/ui/Select";
import userEvent from "@testing-library/user-event";
import { Skeleton } from "../src/components/ui/Skeleton";
import { WakingBanner } from "../src/components/ui/WakingBanner";

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
];

function Harness({ onChange }: { onChange: (v: string) => void }) {
  const [value, setValue] = useState("a");
  return (
    <SegmentedControl
      label="Pick"
      options={options}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange(v);
      }}
    />
  );
}

describe("SegmentedControl", () => {
  it("moves the segmented selection with the arrow keys and keeps one tab stop", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    expect(screen.getByRole("radiogroup", { name: "Pick" })).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("b");
    expect(screen.getByRole("radio", { name: "Beta" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Beta" })).toHaveFocus();
    expect(screen.getAllByRole("radio").map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(screen.getByRole("radio", { name: "Beta" }), { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("c");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Gamma" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("a");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Alpha" }), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("c");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Gamma" }), { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith("a");
  });
});

describe("TyreIcon", () => {
  it("names a tyre by compound and age", () => {
    render(<TyreIcon compound="MEDIUM" age={32} />);
    expect(screen.getByLabelText("Medium tyre, 32 laps old")).toHaveTextContent("M");
  });

  it("falls back to unknown", () => {
    render(<TyreIcon compound={null} />);
    expect(screen.getByLabelText("Unknown tyre")).toHaveTextContent("?");
  });
});

describe("ErrorState", () => {
  it("shows the API's message or a connection hint, and retries", () => {
    const retry = vi.fn();
    const { rerender } = render(<ErrorState error={new ApiError(404, "not_found", "No such session")} onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No such session");
    rerender(<ErrorState error={new TypeError("Failed to fetch")} onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't reach the API. Check your connection and try again.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("retryFor", () => {
  it("offers a retry for a lost connection or a server error only", () => {
    const refetch = vi.fn();
    const lost = retryFor({ error: new TypeError("Failed to fetch"), refetch });
    expect(lost).toBeTypeOf("function");
    lost!();
    expect(refetch).toHaveBeenCalledOnce();
    expect(retryFor({ error: new ApiError(503, "unavailable", "Waking up."), refetch })).toBeTypeOf("function");
    expect(retryFor({ error: new ApiError(404, "not_found", "No."), refetch })).toBeUndefined();
    expect(retryFor({ error: new ApiError(422, "invalid", "Bad."), refetch })).toBeUndefined();
  });
});

describe("small pieces", () => {
  it("labels provenance", () => {
    render(
      <Card title="Order" provenance={<Badge tone="derived">Derived from lap times</Badge>}>
        body
      </Card>,
    );
    expect(screen.getByText("Derived from lap times")).toBeVisible();
    expect(screen.getByRole("region", { name: "Order" })).toBeInTheDocument();
  });

  it("renders skeleton, empty, waking banner and driver chip", () => {
    const remove = vi.fn();
    render(
      <>
        <Skeleton />
        <EmptyState title="Nothing yet">Pick a session</EmptyState>
        <WakingBanner show />
        <DriverChip acronym="VER" colour="3671C6" onRemove={remove} />
      </>,
    );
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.getByText("Waking up the backend (free hosting, up to about a minute)…")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove VER" }));
    expect(remove).toHaveBeenCalledOnce();
  });

  it("hides the waking banner when not shown", () => {
    render(<WakingBanner show={false} />);
    expect(screen.queryByText(/Waking up/)).toBeNull();
  });
});

describe("Cell", () => {
  it("spans by the room the cards have: thirds only when the middle column is wide, halves otherwise", () => {
    const { container } = render(
      <>
        <Cell span="s">small</Cell>
        <Cell>medium</Cell>
        <Cell span="l">large</Cell>
        <Cell span="full">full</Cell>
        <Cell wide>wide</Cell>
      </>,
    );
    const [s, m, l, full, wide] = Array.from(container.children);
    expect(s).toHaveClass("@2xl:col-span-6", "@5xl:col-span-4");
    expect(m).toHaveClass("@2xl:col-span-6", "@5xl:col-span-6");
    expect(l).toHaveClass("@2xl:col-span-12", "@5xl:col-span-8");
    expect(full).toHaveClass("col-span-full");
    expect(wide).toHaveClass("col-span-full");
  });

  it("takes its own span for the narrower tier, so a small card and a large one still fill a row", () => {
    const { container } = render(
      <>
        <Cell span="s" narrow="s">small</Cell>
        <Cell span="l" narrow="l">large</Cell>
        <Cell span="s" narrow="full">full when narrow</Cell>
      </>,
    );
    const [s, l, full] = Array.from(container.children);
    expect(s).toHaveClass("@2xl:col-span-5", "@5xl:col-span-4");
    expect(l).toHaveClass("@2xl:col-span-7", "@5xl:col-span-8");
    expect(full).toHaveClass("@2xl:col-span-12", "@5xl:col-span-4");
  });
});

describe("Select", () => {
  it("opens a listbox, moves with the arrows, picks with Enter and closes on a click outside", async () => {
    const onChange = vi.fn();
    render(<div><Select label="Car" value="a" onChange={onChange}
      options={[{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C" }]} />
      <p>outside</p></div>);
    const box = screen.getByRole("combobox", { name: "Car" });
    expect(box).toHaveTextContent("A");

    await userEvent.click(box);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.queryByRole("listbox")).toBeNull();

    await userEvent.click(box);
    await userEvent.click(screen.getByText("outside"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("stays open while its own list scrolls (to the chosen car, or with the wheel); a page scroll still closes it", async () => {
    render(<Select label="Car" value="c" onChange={vi.fn()}
      options={[{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C" }]} />);
    await userEvent.click(screen.getByRole("combobox", { name: "Car" }));
    fireEvent.scroll(screen.getByRole("listbox"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.scroll(window);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
