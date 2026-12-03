/**
 * Driver comparison (phase 8 remaining pages): the link's first two cars, lap against lap. The settings (which laps)
 * live in the link: `mode` and `laps`. The persona doesn't change anything here. In Live mode the lap pools stop at
 * the lap on screen (spec §7.4).
 */
import { useLocation } from "react-router";

import type { ComparisonMode } from "../api/types";
import { CornersCard } from "../components/compare/CornersCard";
import { DeltaCard } from "../components/compare/DeltaCard";
import { LapsComparedCard } from "../components/compare/LapsComparedCard";
import { SegmentsCard } from "../components/compare/SegmentsCard";
import { TracesCard } from "../components/compare/TracesCard";
import { DriverPicker } from "../components/race/DriverPicker";
import { Cell } from "../components/ui/Cell";
import { useComparison, useDrivers } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useCut } from "../state/view";
import { useUpdateSearch, useUrlState } from "../state/urlState";
import { readableOn, CARD_SURFACE } from "../utils/colour";
import { teamColour } from "../utils/format";
import { useTheme } from "../state/preferences";

const MODES: ComparisonMode[] = ["fastest_clean", "same_lap", "median_clean"];

export function ComparePage() {
  const { state, session } = useDashboard();
  const { sessionKey, cutoff } = useCut();
  const { drivers } = useUrlState();
  const { search } = useLocation();
  const update = useUpdateSearch();
  const roster = useDrivers(sessionKey);
  const surface = CARD_SURFACE[useTheme().theme];

  const params = new URLSearchParams(search);
  const rawMode = params.get("mode");
  const mode = MODES.find((m) => m === rawMode) ?? "fastest_clean";
  const lapsParam = params.get("laps") ?? undefined;
  const dashLap = state.data && state.data.lap > 0 ? state.data.lap : undefined;
  // The last lap a comparison may use: the lap on screen in Live mode, else the race's last.
  const totalLaps = cutoff ?? session.data?.laps ?? undefined;
  const laps = mode === "fastest_clean" ? undefined
    : lapsParam ?? (mode === "same_lap" ? (dashLap === undefined ? undefined : String(dashLap))
      : totalLaps === undefined ? undefined : `2-${totalLaps}`);

  const [carA, carB] = drivers;
  const known = (n: number) => roster.data?.some((d) => d.driver_number === n) ?? true;  // trust until the roster loads
  const valid = drivers.filter(known);
  const both = roster.data !== undefined && drivers.length >= 2 && valid.length >= 2;  // only real roster cars
  const query = useComparison(sessionKey, both ? carA : undefined, both ? carB : undefined, mode, laps, cutoff);

  // errorUpdatedAt survives a refetch of an errored query: the picker's own roster query refetches on mount, which
  // flips `isError` back to pending, and gating on that would loop between the picker and the skeletons.
  const rosterFailed = roster.errorUpdatedAt > 0 && !roster.data;
  if (rosterFailed) {
    return (
      <Cell wide>
        <DriverPicker title="Choose two drivers to compare" reason="The driver list didn't load." count={2} selected={[]} />
      </Cell>
    );
  }

  if (drivers.length < 2 || valid.length < 2) {
    const reason = drivers.length === 0 ? "Pick two cars to compare."
      : drivers.length === 1 && valid.length === 1 ? "Pick one more car to compare with."
      : valid.length < drivers.length
        ? `Car ${drivers.find((n) => !known(n))} isn't in this session. Pick two cars.`
        : "Pick two cars to compare.";
    return (
      <Cell wide>
        <DriverPicker title="Choose two drivers to compare" reason={reason} count={2} selected={valid} />
      </Cell>
    );
  }

  const side = (car: number) => {
    const d = roster.data?.find((r) => r.driver_number === car);
    return { car, acronym: d?.name_acronym ?? String(car), colour: readableOn(teamColour(d?.team_colour), surface) };
  };
  const props = { query, ready: mode === "fastest_clean" || laps !== undefined, a: side(carA), b: side(carB) };
  const settings = {
    mode, laps: lapsParam, dashLap, totalLaps,
    onApply: (next: ComparisonMode, nextLaps?: string) => update((p) => {
      if (next === "fastest_clean") p.delete("mode");
      else p.set("mode", next);
      if (nextLaps) p.set("laps", nextLaps);
      else p.delete("laps");
    }, { replace: false }),
  };

  return (
    <>
      <Cell wide><LapsComparedCard props={props} settings={settings} /></Cell>
      <Cell wide><DeltaCard {...props} /></Cell>
      <Cell wide><TracesCard {...props} /></Cell>
      <Cell wide><SegmentsCard {...props} /></Cell>
      <Cell wide><CornersCard {...props} /></Cell>
    </>
  );
}
