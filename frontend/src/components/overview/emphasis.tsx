/**
 * Which cars the progress charts stress (global constraint: the URL selection, else the top five official
 * finishers), how each is drawn (team colour held to 3:1 on the card; a team's second car dashed) and the legend.
 */
import { useMemo } from "react";

import type { ProgressDriver, ProgressPoint } from "../../api/types";
import { useTheme } from "../../state/preferences";
import { useUrlState } from "../../state/urlState";
import { CARD_SURFACE, readableOn } from "../../utils/colour";
import { teamColour } from "../../utils/format";

export interface Emphasised {
  driver: ProgressDriver;
  colour: string;
  dashed: boolean;
}

export const DASH = "6 4";
export const label = (d: ProgressDriver): string => d.acronym ?? String(d.driver_number);
/** Out of the race: the API's own status, never guessed from the lap count (a replay in progress is short too). */
export const isOut = (d: ProgressDriver): boolean => d.status === "DNF" || d.status === "DNS";

export function useEmphasised(drivers: ProgressDriver[] | undefined): Emphasised[] {
  const selected = useUrlState().drivers;
  const { theme } = useTheme();
  return useMemo(() => {
    if (!drivers) return [];
    const chosen = selected.map((n) => drivers.find((d) => d.driver_number === n))
      .filter((d): d is ProgressDriver => d !== undefined);
    const shown = chosen.length ? chosen : drivers.slice(0, 5);  // the API lists drivers in official order
    const seenTeams = new Set<string>();
    return shown.map((driver) => {
      const team = driver.team_name ?? `#${driver.driver_number}`;
      const dashed = seenTeams.has(team);
      seenTeams.add(team);
      return { driver, dashed, colour: readableOn(teamColour(driver.team_colour), CARD_SURFACE[theme], 3) };
    });
  }, [drivers, selected, theme]);
}

/** Legend of the emphasised cars: a swatch (dashed for the second car of a team), the acronym, OUT for retired. */
export function Legend({ items }: { items: Emphasised[] }) {
  return (
    <ul aria-label="Drivers shown" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-fg">
      {items.map(({ driver, colour, dashed }) => (
        <li key={driver.driver_number} className="flex items-center gap-1.5">
          <svg aria-hidden width="22" height="6" className="shrink-0">
            <line x1="0" x2="22" y1="3" y2="3" stroke={colour} strokeWidth="2.5" strokeLinecap="round"
              strokeDasharray={dashed ? DASH : undefined} />
          </svg>
          <span className="font-semibold">{label(driver)}</span>
          {isOut(driver) && <span className="text-[12px] font-medium text-muted"> OUT</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * The chart's numbers for "Show as table": one row per lap that has a value for any emphasised car, one column per
 * car ("—" where it has none, e.g. after retiring or while lapped).
 */
export function lapTable(items: Emphasised[], text: (p: ProgressPoint) => string | null) {
  const byDriver = items.map(({ driver }) => {
    const cells = new Map<number, string>();
    for (const p of driver.points) {
      const t = text(p);
      if (t !== null) cells.set(p.lap, t);
    }
    return cells;
  });
  const laps = [...new Set(byDriver.flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
  return {
    columns: ["Lap", ...items.map((e) => label(e.driver))],
    rows: laps.map((lap) => [`Lap ${lap}`, ...byDriver.map((m) => m.get(lap) ?? "—")]),
  };
}
