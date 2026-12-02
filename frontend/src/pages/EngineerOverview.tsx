/**
 * Race Engineer overview (spec §5.3, §13 Overview): the numbers behind the race first (takeaways, data summary, race
 * pace), then the race at the dashboard's moment (running order, the header's first driver's speed trace), and what
 * detection found and how far the data can be trusted.
 */
import { ApiError } from "../api/client";
import type { Driver, RaceState } from "../api/types";
import { AskAboutThis } from "../components/assistant/AskAboutThis";
import { DataTrustCard } from "../components/engineer/DataTrustCard";
import { KpiCard } from "../components/engineer/KpiCard";
import { PaceTable } from "../components/engineer/PaceTable";
import { StrongestAnomalies } from "../components/engineer/StrongestAnomalies";
import { TakeawaysCard } from "../components/overview/TakeawaysCard";
import { missedLap } from "../components/race/missedLap";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { SpeedChart } from "../components/SpeedChart";
import { Card } from "../components/ui/Card";
import { Cell } from "../components/ui/Cell";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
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
    body = <EmptyState title="Choose a driver in the header to see their speed trace at this lap." />;
  } else if (loading) {
    body = <Skeleton className="h-80" label="Loading the speed trace" />;
  } else if (lap === undefined) {
    body = <EmptyState title="No completed laps yet at this moment." />;
  } else if (missed) {
    body = <EmptyState title={missedLap(row, row?.acronym ?? driver.acronym, lap)} />;
  } else if (telemetry.isError) {
    // An API answer (e.g. a 404 for a lap that isn't stored) won't change on a retry; a lost connection might.
    const retry = telemetry.error instanceof ApiError ? undefined : () => void telemetry.refetch();
    body = <ErrorState error={telemetry.error} onRetry={retry} />;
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
      <Cell><TakeawaysCard persona="engineer" /></Cell>
      <Cell><KpiCard /></Cell>
      <Cell wide><PaceTable /></Cell>
      <Cell>
        <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
          onToggleDriver={toggleDriver} />
      </Cell>
      {/* With two drivers chosen, the trace follows the first. The right column stacks from the top, so a card
          with little to say (no driver chosen yet) isn't stretched to the running order's height. */}
      <div className="grid min-w-0 content-start gap-4">
        <SpeedTraceCard sessionKey={sessionKey} driverNumber={drivers[0]} state={state.data} loading={loading} />
        <StrongestAnomalies />
        <DataTrustCard />
      </div>
    </>
  );
}
