/**
 * Fan overview (phase 8 slice 2A): the story of the race first (takeaways, result), then its moments and the running
 * order at the dashboard's moment, the charts, the highlights, the tyre strategy, the teammates and the sector times.
 * The shell's grid has 12 columns from lg; each card takes a third, a half, two thirds or the row (spec §7.1).
 */
import { GapChart } from "../components/overview/GapChart";
import { HighlightsCard } from "../components/overview/HighlightsCard";
import { PositionChart } from "../components/overview/PositionChart";
import { RaceStoryCard } from "../components/overview/RaceStoryCard";
import { ResultCard } from "../components/overview/ResultCard";
import { SectorHeatMap } from "../components/overview/SectorHeatMap";
import { TakeawaysCard } from "../components/overview/TakeawaysCard";
import { TeammateBattlesCard } from "../components/overview/TeammateBattlesCard";
import { TyreStrategyCard } from "../components/overview/TyreStrategyCard";
import { HighlightedDrivers } from "../components/race/HighlightedDrivers";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { Cell } from "../components/ui/Cell";
import { useSessions } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useUrlState } from "../state/urlState";

export function FanOverview() {
  const { sessionKey, state } = useDashboard();
  const { drivers, toggleDriver } = useUrlState();
  const sessions = useSessions();
  const loading = sessionKey === undefined ? sessions.isPending : state.isPending;

  return (
    <>
      <HighlightedDrivers />
      <Cell span="l" narrow="m"><TakeawaysCard persona="fan" /></Cell>
      <Cell span="s" narrow="m"><ResultCard /></Cell>
      <Cell span="s" narrow="s"><RaceStoryCard /></Cell>
      <Cell span="s" narrow="l">
        <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
          onToggleDriver={toggleDriver} />
      </Cell>
      <Cell span="s" narrow="full"><GapChart /></Cell>
      <Cell span="full"><PositionChart /></Cell>
      <Cell span="l"><TyreStrategyCard /></Cell>
      <Cell span="s"><HighlightsCard /></Cell>
      <Cell span="m"><TeammateBattlesCard /></Cell>
      <Cell span="m" narrow="full"><SectorHeatMap /></Cell>
    </>
  );
}
