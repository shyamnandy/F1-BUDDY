import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { LapSlider } from "../src/components/race/LapSlider";
import * as fx from "./api-fixtures";

type Props = ComponentProps<typeof LapSlider>;

function setup(overrides: Partial<Props> = {}) {
  const onChange = vi.fn();
  const onFollow = vi.fn();
  const props = (more: Partial<Props> = {}): Props => ({
    totalLaps: 51, periods: fx.sessionDetail.periods, lap: 30, following: false, runActive: false,
    onChange, onFollow, ...overrides, ...more,
  });
  const view = render(<LapSlider {...props()} />);
  const rerender = (more: Partial<Props>) => view.rerender(<LapSlider {...props(more)} />);
  return { ...view, rerender, onChange, onFollow };
}

const slider = () => screen.getByRole("slider", { name: "Lap" });
const move = (lap: number) => fireEvent.change(slider(), { target: { value: String(lap) } });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("LapSlider", () => {
  it("scrubs to a lap once the thumb settles", () => {
    vi.useFakeTimers();
    const { onChange } = setup();

    expect(slider()).toHaveAttribute("min", "1");
    expect(slider()).toHaveAttribute("max", "51");
    expect(slider()).toHaveValue("30");
    expect(slider()).toHaveAttribute("aria-valuetext", "Lap 30 of 51");
    expect(screen.queryByText("Lap 30 of 51")).toBeNull();  // the strip shows the committed lap

    move(33);
    // The thumb and its lap follow at once; the lap is committed (one request) only when it settles.
    expect(slider()).toHaveValue("33");
    expect(slider()).toHaveAttribute("aria-valuetext", "Lap 33 of 51");
    expect(screen.getByText("Lap 33 of 51")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    wait(200);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(33);
  });

  it("commits a drag once: when it pauses, or at once on release", () => {
    // I1: every input event used to commit, so one drag across the race sent about 50 requests.
    vi.useFakeTimers();
    const { onChange } = setup();

    for (let lap = 31; lap <= 40; lap += 1) {
      move(lap);
      wait(50);  // quicker than the pause that commits
    }
    expect(onChange).not.toHaveBeenCalled();
    wait(150);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(40);

    for (const lap of [41, 44, 47]) move(lap);
    fireEvent.pointerUp(slider());
    expect(onChange).toHaveBeenLastCalledWith(47);
    wait(1000);
    expect(onChange).toHaveBeenCalledTimes(2);  // the release committed it; the pause adds nothing
    fireEvent.pointerUp(slider());
    expect(onChange).toHaveBeenCalledTimes(2);  // nothing new to commit
  });

  it("follows the committed lap when it changes from outside, but not under a moving thumb", () => {
    vi.useFakeTimers();
    const { rerender, onChange } = setup({ runActive: true, following: true, lap: 34 });

    rerender({ lap: 35 });  // the replay clock moved on
    expect(slider()).toHaveValue("35");

    move(20);
    rerender({ lap: 36 });  // a tick during the drag doesn't pull the thumb from under the pointer
    expect(slider()).toHaveValue("20");
    wait(200);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(20);

    rerender({ lap: 20, following: false });  // the link caught up
    expect(slider()).toHaveValue("20");
    expect(screen.queryByText("Lap 20 of 51")).toBeNull();
    rerender({ lap: 12 });  // Back, or a shared link
    expect(slider()).toHaveValue("12");
    expect(slider()).toHaveAttribute("aria-valuetext", "Lap 12 of 51");
  });

  it("shades and names the Safety Car laps", () => {
    const { container, rerender } = setup();

    expect(container.querySelectorAll("[data-period]")).toHaveLength(2);
    expect(screen.getByText("Safety Car: laps 31–35, 36–38").closest(".sr-only")).not.toBeNull();
    expect(slider()).toHaveAccessibleDescription("Safety Car: laps 31–35, 36–38");
    // A visible legend says what the shading means, so it never rests on colour alone.
    expect(screen.getByText("Safety Car")).toBeInTheDocument();

    rerender({
      periods: [
        { period_type: "VSC", start_lap: 12, end_lap: 12 },
        { period_type: "RED", start_lap: 40, end_lap: null },  // still open: the replay hasn't reached its end
        { period_type: "SC", start_lap: null, end_lap: null },  // no lap to place it on
      ],
    });
    expect(container.querySelectorAll("[data-period]")).toHaveLength(2);
    expect(slider()).toHaveAccessibleDescription("Virtual Safety Car: lap 12. Red flag: from lap 40");
    expect(screen.getByText("Virtual Safety Car · Red flag")).toBeInTheDocument();
    expect(screen.queryByText(/^Safety Car:/)).toBeNull();
  });

  it("offers to follow the replay during a run", async () => {
    const { rerender, onChange, onFollow } = setup({ runActive: true });

    await userEvent.click(screen.getByRole("button", { name: "Follow replay" }));
    expect(onFollow).toHaveBeenCalledOnce();

    rerender({ following: true, lap: 34 });
    expect(screen.getByText("Following the replay clock")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Follow replay" })).toBeNull();
    move(20);
    fireEvent.pointerUp(slider());
    expect(onChange).toHaveBeenCalledWith(20);

    rerender({ runActive: false, following: false });
    expect(screen.queryByText("Following the replay clock")).toBeNull();
    expect(screen.queryByRole("button", { name: "Follow replay" })).toBeNull();
  });
  it("is read-only in Live mode: it shows the stream's lap, and nothing moves it", () => {
    vi.useFakeTimers();
    const { onChange } = setup({ lap: 9, following: true, runActive: true, readOnly: true });

    expect(slider()).toBeDisabled();
    expect(slider()).toHaveValue("9");
    move(30);
    wait(200);
    fireEvent.pointerUp(slider());
    expect(slider()).toHaveValue("9");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Follow replay" })).toBeNull();
  });

  it("says where to scrub when Live mode shows no stream", () => {
    setup({ readOnly: true });
    expect(slider()).toBeDisabled();
    expect(screen.getByText("Full race to move through laps")).toBeInTheDocument();
  });
});
