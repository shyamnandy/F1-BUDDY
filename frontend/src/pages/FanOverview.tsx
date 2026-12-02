/**
 * Fan overview (phase 8 slice 2A): the story of the race first (takeaways, result), then its moments and the running
 * order at the dashboard's moment, the charts, the highlights, the tyre strategy, the teammates and the sector times.
 * The shell's grid has two columns from lg; each card is a grid item, and the wide charts span both.
 */
import type { ReactNode } from "react";

import { GapChart } from "../components/overview/GapChart";
import { HighlightsCard } from "../components/overview/HighlightsCard";
import { PositionChart } from "../components/overview/PositionChart";
import { RaceStoryCard } from "../components/overview/RaceStoryCard";
import { ResultCard } from "../components/overview/ResultCard";
import { SectorHeatMap } from "../components/overview/SectorHeatMap";
import { TakeawaysCard } from "../components/overview/TakeawaysCard";
import { TeammateBattlesCard } from "../components/overview/TeammateBattlesCard";
import { TyreStrategyCard } from "../components/overview/TyreStrategyCard";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { useSessions } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useUrlState } from "../state/urlState";

/** One grid cell that lets its card fill the row's height (cards in a row line up). */
function Cell({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return <div className={`min-w-0 *:h-full ${wide ? "lg:col-span-2" : ""}`}>{children}</div>;
}

export function FanOverview() {
  const { sessionKey, state } = useDashboard();
  const { drivers, toggleDriver } = useUrlState();
  const sessions = useSessions();
  const loading = sessionKey === undefined ? sessions.isPending : state.isPending;

  return (
    <>
      <Cell><TakeawaysCard persona="fan" /></Cell>
      <Cell><ResultCard /></Cell>
      <Cell><RaceStoryCard /></Cell>
      <Cell>
        <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
          onToggleDriver={toggleDriver} />
      </Cell>
      <Cell wide><PositionChart /></Cell>
      <Cell><GapChart /></Cell>
      <Cell><HighlightsCard /></Cell>
      <Cell wide><TyreStrategyCard /></Cell>
      <Cell><TeammateBattlesCard /></Cell>
      <Cell><SectorHeatMap /></Cell>
    </>
  );
}
