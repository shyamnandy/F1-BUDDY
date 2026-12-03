/**
 * Telemetry (phase 8 remaining pages): speed, RPM, throttle, brake and gear for the link's first driver on the
 * dashboard's lap, against seconds into the lap. While the dashboard follows a replay run the chart grows with the
 * replay clock.
 */
import { useMemo } from "react";
import { Link, useLocation } from "react-router";

import type { Telemetry } from "../../api/types";
import { useDrivers, useLapTelemetry } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUrlState } from "../../state/urlState";
import { formatCount, placeholderReadings, teamColour } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { StackedChart, type ChartPanel } from "../charts/StackedChart";
import { missedLap } from "../race/missedLap";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

function Traces({ trace, acronym, colour }: { trace: Telemetry; acronym: string; colour: string }) {
  const { x, panels } = useMemo(() => {
    const zero = Date.parse(trace.points[0].date);
    const series = (key: "speed" | "rpm" | "throttle" | "brake" | "n_gear") => [{
      key, label: acronym, colour, values: trace.points.map((p) => p[key]),
    }];
    const panels: ChartPanel[] = [
      { id: "speed", label: "Speed", unit: "km/h", height: 160, series: series("speed") },
      { id: "rpm", label: "RPM", unit: "rpm", height: 110, series: series("rpm") },
      { id: "throttle", label: "Throttle", unit: "%", height: 70, domain: [0, 100], series: series("throttle") },
      { id: "brake", label: "Brake", unit: "%", height: 50, step: true, domain: [0, 100], ticks: [0, 100], series: series("brake") },
      { id: "gear", label: "Gear", unit: "", height: 60, step: true, domain: [0, 8], series: series("n_gear") },
    ];
    return { x: trace.points.map((p) => (Date.parse(p.date) - zero) / 1000), panels };
  }, [trace, acronym, colour]);

  return (
    <>
      <StackedChart label={`Telemetry for ${acronym}, lap ${trace.lap_number}: speed, RPM, throttle, brake and gear`}
        x={x} xUnit="s" panels={panels} />
      <ul className="mt-2 grid gap-0.5 text-[12px] text-muted">
        <li>DRS isn't used in 2026, so it isn't shown.</li>
        {trace.placeholder_samples > 0 && (() => {
          const p = placeholderReadings(trace.placeholder_samples, formatCount(trace.placeholder_samples));
          return <li>{p.text} {p.verb} shown as {p.verb === "is" ? "a gap" : "gaps"}.</li>;
        })()}
        {trace.downsampled && (
          <li>Downsampled to {formatCount(trace.points.length)} of {formatCount(trace.total_points)} samples.</li>
        )}
      </ul>
    </>
  );
}

export function TelemetryCard() {
  const { sessionKey, state, moment } = useDashboard();
  const { drivers } = useUrlState();
  const { search } = useLocation();  // the link keeps the race, persona and lap
  const car = drivers[0];
  const roster = useDrivers(sessionKey);
  const driver = roster.data?.find((d) => d.driver_number === car);
  const row = state.data?.order.find((r) => r.driver_number === car);
  const acronym = driver?.name_acronym ?? row?.acronym ?? String(car);
  const colour = teamColour(driver?.team_colour ?? row?.team_colour);
  const lap = state.data && state.data.lap > 0 ? state.data.lap : undefined;  // lap 0: the replay has only just started
  const missed = car !== undefined && lap !== undefined
    && (row === undefined || row.retired || row.laps_completed < lap);
  const telemetry = useLapTelemetry(sessionKey, car, missed ? undefined : lap, moment.following ? moment.at : undefined);
  // The previous answer bridges lap changes for this driver only: never another driver's (or session's) trace.
  const fits = telemetry.data?.driver_number === car && telemetry.data?.session_key === sessionKey;
  const trace = telemetry.isPlaceholderData && !fits ? undefined : telemetry.data;

  let body;
  if (car === undefined) {
    body = (
      <EmptyState title={<>
        Choose a driver on the{" "}
        <Link to={{ pathname: "/driver", search }}
          className="font-semibold text-accent-ink underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          Driver page
        </Link>
        {" "}to see their telemetry.
      </>} />
    );
  } else if (state.isPending) {
    body = <Skeleton className="h-80" label="Loading the telemetry" />;
  } else if (lap === undefined) {
    body = <EmptyState title="No completed laps yet at this moment." />;
  } else if (missed) {
    body = <EmptyState title={missedLap(row, acronym, lap)} />;
  } else if (telemetry.isError) {
    body = <ErrorState error={telemetry.error} onRetry={retryFor(telemetry)} />;
  } else if (!trace) {
    body = <Skeleton className="h-80" label="Loading the telemetry" />;
  } else if (trace.points.length === 0) {
    body = <EmptyState title="No telemetry samples were recorded for this lap." />;
  } else {
    body = <Traces trace={trace} acronym={acronym} colour={colour} />;
  }

  const ready = car !== undefined && lap !== undefined;
  return (
    <Card title="Telemetry" subtitle={ready ? `${acronym} on lap ${lap}` : undefined}
      provenance={ready ? <Badge tone="official">OpenF1 car data</Badge> : undefined}
      actions={ready ? <AskAboutThis card="telemetry" lap={lap} driver={acronym} /> : undefined} className="min-w-0">
      {body}
    </Card>
  );
}
