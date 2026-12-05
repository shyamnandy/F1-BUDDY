/**
 * Chips laid over a lap chart's plot area at their lap (spec §7.6). Decorative over the chart: the same facts stay in
 * the chart's table view. Hidden where the chart is too narrow for them.
 */
import type { Callout } from "../../utils/callouts";

const DOT: Record<Callout["kind"], string> = { now: "bg-accent", SC: "bg-sc", VSC: "bg-sc", RED: "bg-red" };

export function ChartCallouts({ callouts, totalLaps, plotLeft, plotRight }:
  { callouts: Callout[]; totalLaps: number; plotLeft: number; plotRight: number }) {
  if (callouts.length === 0 || totalLaps < 2) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1 hidden h-0 @2xl:block">
      {callouts.map((c, i) => {
        const share = Math.min(1, Math.max(0, (c.lap - 1) / (totalLaps - 1)));
        return (
          <span key={`${c.kind}-${c.lap}`}
            style={{ left: `calc(${plotLeft}px + ${share} * (100% - ${plotLeft + plotRight}px))`, top: `${i * 28}px` }}
            className={`absolute inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-chip px-2 py-1 text-[11.5px] font-medium leading-none text-fg shadow-[0_6px_16px_-8px_rgba(58,42,32,.3)] ${share > 0.8 ? "-translate-x-full" : share < 0.15 ? "translate-x-0" : ""}`}>
            <span className={`size-1.5 rounded-full ${DOT[c.kind]}`} />
            {c.label}
          </span>
        );
      })}
    </div>
  );
}
