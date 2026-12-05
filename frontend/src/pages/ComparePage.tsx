/**
 * Driver comparison (phase 8 remaining pages): the link's first two cars, lap against lap. The settings (which laps)
 * live in the link: `mode` and `laps`. The persona doesn't change anything here. In Live mode the lap pools stop at
 * the lap on screen (spec §7.4).
 */
import { useRef } from "react";
import { useLocation } from "react-router";

import type { ComparisonMode } from "../api/types";
import { CornersCard } from "../components/compare/CornersCard";
import { DeltaCard } from "../components/compare/DeltaCard";
import { LapsComparedCard } from "../components/compare/LapsComparedCard";
import { SegmentsCard } from "../components/compare/SegmentsCard";
import { TracesCard } from "../components/compare/TracesCard";
import { HeadToHeadCard } from "../components/compare/HeadToHeadCard";
import { RaceNumbersCard } from "../components/compare/RaceNumbersCard";
import { RivalriesList } from "../components/compare/RivalriesList";
import { CompareButton, VsCards, surnameOf } from "../components/compare/VsCards";
import { Card } from "../components/ui/Card";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";
import { ErrorState, retryFor } from "../components/ui/ErrorState";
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
  // A hand-edited link with one car twice: the parsed list holds it once, so look at the raw parameter.
  const rawCars = (params.get("drivers") ?? "").split(",").filter(Boolean);
  const sameCar = rawCars.length >= 2 && new Set(rawCars).size === 1;
  const both = roster.data !== undefined && drivers.length >= 2 && valid.length >= 2;  // only real roster cars
  const query = useComparison(sessionKey, both ? carA : undefined, both ? carB : undefined, mode, laps, cutoff);
  const resultsRef = useRef<HTMLDivElement>(null);

  // errorUpdatedAt survives a refetch of an errored query: the picker's own roster query refetches on mount, which
  // flips `isError` back to pending, and gating on that would loop between the picker and the skeletons.
  const rosterFailed = roster.errorUpdatedAt > 0 && !roster.data;
  if (rosterFailed) {
    return (
      <Section index="01" eyebrow="Head to head" title="Two drivers, side by side" compact>
        <Cell wide>
          <Card title="Choose two drivers to compare" subtitle="The driver list didn't load.">
            <ErrorState error={roster.error} onRetry={retryFor(roster)} />
          </Card>
        </Cell>
      </Section>
    );
  }

  // The cards show the link's first two real cars; cars the session doesn't have are dropped from the cards.
  const shownA = sameCar ? undefined : valid[0];
  const shownB = sameCar ? undefined : valid[1];
  const pick = (side: "a" | "b", n: number) => update((p) => {
    const next = side === "a" ? [n, shownB] : [shownA, n];
    p.set("drivers", next.filter((c): c is number => c !== undefined).join(","));
  }, { replace: false });
  const reason = roster.data === undefined ? "Loading the drivers…"
    : sameCar ? "Pick two different drivers"
    : drivers.length === 0 ? "Pick two drivers to compare."
    : valid.length < drivers.length ? `Car ${drivers.find((n) => !known(n))} isn't in this session. Pick two cars.`
    : valid.length === 1 ? "Pick a second driver to compare."
    : undefined;
  const nameOf = (car: number) => surnameOf(roster.data?.find((r) => r.driver_number === car), car);
  const header = (
    <Section index="01" eyebrow="Head to head"
      title={shownA !== undefined && shownB !== undefined ? `${nameOf(shownA)} vs ${nameOf(shownB)}` : "Two drivers, side by side"}
      compact>
      <Cell wide>
        <VsCards roster={roster.data ?? []} a={shownA} b={shownB} onPick={pick} />
      </Cell>
      <Cell wide fit>
        <CompareButton label={reason === undefined ? `Compare ${nameOf(valid[0])} and ${nameOf(valid[1])}` : "Compare"}
          reason={reason}
          onPress={() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />
      </Cell>
    </Section>
  );

  const rivalriesRow = (
    <Section index="02" eyebrow="Rivalries" title="Battles in this race"
      lede="The pairs that fought for the same piece of track, and how often the order changed.">
      <Cell wide><RivalriesList /></Cell>
    </Section>
  );
  if (reason !== undefined || !both) return <>{header}{rivalriesRow}</>;

  const side = (car: number) => {
    const d = roster.data?.find((r) => r.driver_number === car);
    return { car, acronym: d?.name_acronym ?? String(car), name: surnameOf(d, car), colour: readableOn(teamColour(d?.team_colour), surface) };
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
      {header}
      {rivalriesRow}
      <Section index="03" eyebrow="On track" title="Lap against lap"
        lede="Who finished ahead, the race in numbers, then the two cars' laps laid over each other.">
      <div id="compare-results" ref={resultsRef} className="col-span-full grid scroll-mt-24 grid-cols-subgrid gap-y-4">
        <Cell wide><HeadToHeadCard a={props.a} b={props.b} /></Cell>
        <Cell wide><RaceNumbersCard a={props.a} b={props.b} /></Cell>
        <Cell wide><LapsComparedCard props={props} settings={settings} /></Cell>
        <Cell wide><DeltaCard {...props} /></Cell>
        <Cell wide><TracesCard {...props} /></Cell>
        <Cell wide><SegmentsCard {...props} /></Cell>
        <Cell wide><CornersCard {...props} /></Cell>
      </div>
      </Section>
    </>
  );
}
