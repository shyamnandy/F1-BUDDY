/**
 * Race Engineer overview (spec §5.3, §13 Overview; bento spans per the live demo redesign §7.1): the data summary,
 * race pace beside how far the data can be trusted, what detection found beside the takeaways, then the race at the
 * dashboard's moment (running order, the link's first driver's speed trace).
 */
import type { Driver, RaceState } from "../api/types";
import { AskAboutThis } from "../components/assistant/AskAboutThis";
import { DataTrustCard } from "../components/engineer/DataTrustCard";
import { KpiCard } from "../components/engineer/KpiCard";
import { PaceTable } from "../components/engineer/PaceTable";
import { StrongestAnomalies } from "../components/engineer/StrongestAnomalies";
import { TakeawaysCard } from "../components/overview/TakeawaysCard";
import { missedLap } from "../components/race/missedLap";
import { HighlightedDrivers } from "../components/race/HighlightedDrivers";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { SpeedChart } from "../components/SpeedChart";
import { Card } from "../components/ui/Card";
import { Cell } from "../components/ui/Cell";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState, retryFor } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useDrivers, useLapTelemetry, useSessions } from "../hooks/queries";
import { useDashboard } from "../state/dashboard";
import { useUrlState } from "../state/urlState";
import { teamColour } from "../utils/format";

/** The car's acronym and team colour: from the driver list, else the running order, else just its number. */
function identify(driverNumber: number, drivers?: Driver[], state?: RaceState) {
  const driver = drivers?.find((d) => d.driver_number === driverNumber);
  const row = state?.order.find((r) => r.driver_number === driverNumber);
  return {
    acronym: driver?.name_acronym ?? row?.acronym ?? String(driverNumber),
    colour: teamColour(driver?.team_colour ?? row?.team_colour),
  };
}

interface SpeedTraceProps {
  sessionKey?: number;
  driverNumber?: number;
  state?: RaceState;
  loading: boolean;
}

function SpeedTraceCard({ sessionKey, driverNumber, state, loading }: SpeedTraceProps) {
  const drivers = useDrivers(sessionKey);
  const lap = state && state.lap > 0 ? state.lap : undefined;  // lap 0: the replay has only just started
  const row = state?.order.find((r) => r.driver_number === driverNumber);
  // A car without this lap has no telemetry for it: say so instead of asking the API for a 404.
  const missed = driverNumber !== undefined && lap !== undefined
    && (row === undefined || row.retired || row.laps_completed < lap);
  const telemetry = useLapTelemetry(sessionKey, driverNumber, missed ? undefined : lap);
  // The previous answer bridges lap changes for this driver only: never another driver's (or session's) trace.
  const placeholderFits = telemetry.data?.driver_number === driverNumber && telemetry.data?.session_key === sessionKey;
  const trace = telemetry.isPlaceholderData && !placeholderFits ? undefined : telemetry.data;
  const driver = driverNumber === undefined ? undefined : identify(driverNumber, drivers.data, state);

  let body;
  if (!driver) {
    body = <EmptyState title="Pick a car in the running order to see their speed trace at this lap." />;
  } else if (loading) {
    body = <Skeleton className="h-80" label="Loading the speed trace" />;
  } else if (lap === undefined) {
    body = <EmptyState title="No completed laps yet at this moment." />;
  } else if (missed) {
    body = <EmptyState title={missedLap(row, row?.acronym ?? driver.acronym, lap)} />;
  } else if (telemetry.isError) {
    body = <ErrorState error={telemetry.error} onRetry={retryFor(telemetry)} />;
  } else if (!trace) {
    body = <Skeleton className="h-80" label="Loading the speed trace" />;
  } else if (trace.points.length === 0) {
    body = <EmptyState title="No telemetry samples were recorded for this lap." />;
  } else {
    body = <SpeedChart telemetry={trace} driverLabel={driver.acronym} colour={driver.colour} />;
  }

  return (
    <Card title="Speed trace" subtitle={driver && lap !== undefined ? `${driver.acronym} on lap ${lap}` : undefined}
      actions={driver && lap !== undefined ? <AskAboutThis card="speed_trace" lap={lap} driver={driver.acronym} /> : undefined}
      className="min-w-0">
      {body}
    </Card>
  );
}

export function EngineerOverview() {
  const { sessionKey, state } = useDashboard();
  const { drivers, toggleDriver } = useUrlState();
  const sessions = useSessions();
  // Without a session (the list failed or is empty) there is nothing to load; the shell says why.
  const loading = sessionKey === undefined ? sessions.isPending : state.isPending;

  return (
    <>
      <HighlightedDrivers />
      <Cell span="full"><KpiCard /></Cell>
      <Cell span="l"><PaceTable /></Cell>
      <Cell span="s" narrow="s"><DataTrustCard /></Cell>
      <Cell span="m" narrow="l"><StrongestAnomalies /></Cell>
      <Cell span="m"><TakeawaysCard persona="engineer" /></Cell>
      <Cell span="m">
        <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
          onToggleDriver={toggleDriver} />
      </Cell>
      {/* With two drivers chosen, the trace follows the first. Its own height: with no driver chosen yet it has
          little to say and shouldn't stretch to the running order's height. */}
      <Cell span="m" narrow="full" fit>
        <SpeedTraceCard sessionKey={sessionKey} driverNumber={drivers[0]} state={state.data} loading={loading} />
      </Cell>
    </>
  );
}
