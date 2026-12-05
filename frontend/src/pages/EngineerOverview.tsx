/**
 * Race Engineer overview as numbered sections (Motorq-inspired redesign, spec §7.5): 01 what arrived (the data in
 * figures beside how far it can be trusted), 02 pace (the table and the speed trace of the link's first driver, else
 * the leader), 03 what detection found beside the running order, then Buddy's read in the espresso panel.
 */
import type { Driver, RaceState } from "../api/types";
import { AskAboutThis } from "../components/assistant/AskAboutThis";
import { DataTrustCard } from "../components/engineer/DataTrustCard";
import { KpiCard } from "../components/engineer/KpiCard";
import { PaceTable } from "../components/engineer/PaceTable";
import { StrongestAnomalies } from "../components/engineer/StrongestAnomalies";
import { BuddysRead } from "../components/overview/BuddysRead";
import { missedLap } from "../components/race/missedLap";
import { HighlightedDrivers } from "../components/race/HighlightedDrivers";
import { RunningOrderCard } from "../components/race/RunningOrderCard";
import { SpeedChart } from "../components/SpeedChart";
import { Card } from "../components/ui/Card";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";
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
  /** The car the link names (clicked in the running order or carried over from Compare); none shows the leader. */
  picked?: number;
  onClearPick(): void;
  state?: RaceState;
  loading: boolean;
}

function SpeedTraceCard({ sessionKey, picked, onClearPick, state, loading }: SpeedTraceProps) {
  const drivers = useDrivers(sessionKey);
  // With no pick the card follows the race leader, and says so: it never shows a car nobody asked for unlabelled.
  const leader = state?.order.find((r) => !r.retired)?.driver_number ?? state?.order[0]?.driver_number;
  const driverNumber = picked ?? leader;
  const isLeader = picked === undefined;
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
    body = <EmptyState title="The speed trace appears once the race has a running order." />;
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
    <Card title="Speed trace"
      subtitle={driver && lap !== undefined
        ? `${isLeader ? "Race leader · " : ""}${driver.acronym} on lap ${lap}` : undefined}
      actions={driver && lap !== undefined ? (
        <>
          {!isLeader && (
            <button type="button" onClick={onClearPick}
              className="min-h-8 rounded-lg border border-line px-3 text-[13px] font-medium text-accent-ink transition-colors hover:bg-bubble focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Back to leader
            </button>
          )}
          <AskAboutThis card="speed_trace" lap={lap} driver={driver.acronym} />
        </>
      ) : undefined}
      className="min-w-0">
      {body}
    </Card>
  );
}

export function EngineerOverview() {
  const { sessionKey, state } = useDashboard();
  const { drivers, toggleDriver, clearDrivers } = useUrlState();
  const sessions = useSessions();
  // Without a session (the list failed or is empty) there is nothing to load; the shell says why.
  const loading = sessionKey === undefined ? sessions.isPending : state.isPending;

  return (
    <>
      <HighlightedDrivers />
      <Section index="01" eyebrow="Data summary" title="What arrived" compact>
        <Cell span="l" narrow="full"><KpiCard /></Cell>
        <Cell span="s" narrow="full"><DataTrustCard /></Cell>
      </Section>
      <Section index="02" eyebrow="Pace" title="Who is quick"
        lede="Clean-lap pace for every car, and the speed trace of the lap on screen.">
        <Cell span="l" narrow="full"><PaceTable /></Cell>
        {/* With two drivers chosen, the trace follows the first. Its own height: with no driver chosen yet it has
            little to say and shouldn't stretch to the table's height. */}
        <Cell span="s" narrow="full" fit>
          <SpeedTraceCard sessionKey={sessionKey} picked={drivers[0]} onClearPick={clearDrivers} state={state.data} loading={loading} />
        </Cell>
      </Section>
      <Section index="03" eyebrow="Detection" title="What the detector found"
        lede="The strongest anomalies so far, beside the order they happened in.">
        <Cell span="m"><StrongestAnomalies /></Cell>
        <Cell span="m">
          <RunningOrderCard state={state.data} loading={loading} error={state.error} selected={drivers}
            onToggleDriver={toggleDriver} />
        </Cell>
      </Section>
      <BuddysRead persona="engineer" />
    </>
  );
}
