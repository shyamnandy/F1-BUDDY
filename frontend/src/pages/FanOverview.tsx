/**
 * Fan overview as numbered sections (Motorq-inspired redesign, spec §7.5): 01 where everyone stands (the figures, the
 * running order with places gained, the gap chart), 02 how the race unfolded, 03 strategy, then Buddy's read in the
 * espresso panel. Inside a section the cards keep the 12-column spans.
 */
import { GapChart } from "../components/overview/GapChart";
import { HighlightsCard } from "../components/overview/HighlightsCard";
import { PositionChart } from "../components/overview/PositionChart";
import { RaceStoryCard } from "../components/overview/RaceStoryCard";
import { ResultCard } from "../components/overview/ResultCard";
import { SectorHeatMap } from "../components/overview/SectorHeatMap";
import { TeammateBattlesCard } from "../components/overview/TeammateBattlesCard";
import { TyreStrategyCard } from "../components/overview/TyreStrategyCard";
import { HighlightedDrivers } from "../components/race/HighlightedDrivers";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { BuddysRead } from "../components/overview/BuddysRead";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";
import { Stat, StatRow } from "../components/ui/Stat";
import { useRaceProgress, useSessions } from "../hooks/queries";
import { placesGained, raceNowStats } from "../utils/raceNow";
import { useDashboard } from "../state/dashboard";
import { useUrlState } from "../state/urlState";

export function FanOverview() {
  const { sessionKey, state } = useDashboard();
  const { drivers, toggleDriver } = useUrlState();
  const sessions = useSessions();
  const loading = sessionKey === undefined ? sessions.isPending : state.isPending;

  const progress = useRaceProgress(sessionKey).data;
  const race = state.data;
  const now = race ? raceNowStats(race) : undefined;
  const gained = (driverNumber: number) => {
    const row = race?.order.find((r) => r.driver_number === driverNumber);
    return row ? placesGained(progress, driverNumber, row.position) : null;
  };

  return (
    <>
      <HighlightedDrivers />
      <Section index="01" eyebrow="The race now" title="Where everyone stands" compact>
        {now && (
          <div className="col-span-full mb-2">
            <StatRow label="The race now">
              <Stat label="Gap, first to second" value={now.gap} />
              <Stat label={now.fastest ? `Fastest lap · ${now.fastest.who}` : "Fastest lap"} value={now.fastest?.value ?? "—"} />
              <Stat label="Pit stops so far" value={now.stops} />
              <Stat label="Cars out" value={now.retired} />
            </StatRow>
          </div>
        )}
        <Cell span="s" narrow="full">
          <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
            onToggleDriver={toggleDriver} gained={gained} />
        </Cell>
        <Cell span="l" narrow="full"><GapChart /></Cell>
      </Section>
      <Section index="02" eyebrow="How it unfolded" title="The race, lap by lap"
        lede="Every car's place on every lap, and the moments that changed the order.">
        <Cell span="full"><PositionChart /></Cell>
        <Cell span="s" narrow="m"><RaceStoryCard /></Cell>
        <Cell span="s" narrow="m"><HighlightsCard /></Cell>
        <Cell span="s" narrow="full"><ResultCard /></Cell>
      </Section>
      <Section index="03" eyebrow="Strategy" title="Tyres, teammates and sectors"
        lede="Who ran what, who beat whom in the same car, and where on the lap the time was found.">
        <Cell span="l"><TyreStrategyCard /></Cell>
        <Cell span="s"><TeammateBattlesCard /></Cell>
        <Cell span="full"><SectorHeatMap /></Cell>
      </Section>
      <BuddysRead persona="fan" />
    </>
  );
}
