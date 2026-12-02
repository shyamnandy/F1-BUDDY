/**
 * Lap analysis (phase 8 remaining pages): one lap in detail. Its times and conditions, speed, throttle, brake and gear
 * over distance, and each braking zone's numbers. Distances come from integrating speed, so they are approximate.
 */
import type { ReactNode } from "react";

import type { LapAnalysis } from "../../api/types";
import { ApiError } from "../../api/client";
import { useLapAnalysis } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { formatCount, formatLapTime, formatTemp, teamColour, tyreAge } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { TyreIcon } from "../race/TyreIcon";
import { StackedChart, type ChartPanel } from "../charts/StackedChart";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { acronymOf, statusText, type DriverProps } from "./shared";

const seconds = (s: number | null | undefined): string => (s == null ? "—" : `${s.toFixed(3)} s`);
const kmh = (v: number | null | undefined): string => (v == null ? "—" : `${Math.round(v)} km/h`);
const metres = (v: number | null | undefined): string => (v == null ? "—" : `${Math.round(v)} m`);

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium text-muted">{label}</dt>
      <dd className="tabular mt-0.5 text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

function Facts({ a, lap }: { a: LapAnalysis; lap: number }) {
  const { lap: detail } = a;
  const traps = detail.speed_traps;
  const clean = detail.clean === true && detail.reasons.length === 0 && detail.flags.length === 0;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4" aria-label={`Lap ${lap} facts`}>
      <Fact label="Lap time">{formatLapTime(detail.lap_duration)}</Fact>
      <Fact label="Sectors">
        <span className="block text-[13px] font-medium leading-snug">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block">S{i + 1} {seconds(detail.sectors[i])}</span>
          ))}
        </span>
      </Fact>
      <Fact label="Speed traps">
        <span className="block text-[13px] font-medium leading-snug">
          {(["i1", "i2", "st"] as const).map((k) => (
            <span key={k} className="block">{k === "st" ? "ST" : k.toUpperCase()} {kmh(traps[k])}</span>
          ))}
        </span>
      </Fact>
      <Fact label="Status">
        {clean ? <Badge tone="derived">Clean</Badge> : <span className="text-[13px] font-medium">{statusText({ clean: false, reasons: detail.reasons, flags: detail.flags })}</span>}
        <span className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-muted">
          <TyreIcon compound={detail.conditions.compound} age={detail.conditions.tyre_age_laps} />
          {detail.conditions.tyre_age_laps != null && <span>{tyreAge(detail.conditions.tyre_age_laps)}</span>}
          {detail.conditions.track_temperature_c != null && <span>· {formatTemp(detail.conditions.track_temperature_c)}</span>}
        </span>
      </Fact>
    </dl>
  );
}

function Zones({ a }: { a: LapAnalysis }) {
  const TH = "pb-2 pr-3 text-left text-[12px] font-medium text-muted";
  const TD = "border-t border-line py-1.5 pr-3 text-[14px] whitespace-nowrap";
  return (
    <div className="overflow-x-auto">
      <table className="tabular w-full border-collapse text-left">
        <caption className="sr-only">Braking zones</caption>
        <thead>
          <tr>
            {["Zone", "Brake onset", "Braking distance", "Minimum speed", "Minimum gear", "Throttle pick-up"].map((c) => (
              <th key={c} scope="col" className={TH}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {a.zones.map((z) => (
            <tr key={z.number}>
              <th scope="row" className={`${TD} font-semibold`}>{z.label}</th>
              <td className={TD}>{metres(z.onset_m)}</td>
              <td className={TD}>{metres(z.braking_distance_m)}</td>
              <td className={TD}>{z.min_speed_kmh == null ? "—" : `${kmh(z.min_speed_kmh)} at ${metres(z.min_speed_m)}`}</td>
              <td className={TD}>{z.min_gear ?? "—"}</td>
              <td className={TD}>{metres(z.throttle_pickup_m)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ a, lap, colour }: { a: LapAnalysis; lap: number; colour: string }) {
  const { trace } = a;
  const series = (label: string, values: (number | null)[]) => [{ key: "v", label, colour, values }];
  const panels: ChartPanel[] = [
    { id: "speed", label: "Speed", unit: "km/h", height: 180, series: series("Speed", trace.speed) },
    { id: "throttle", label: "Throttle", unit: "%", height: 70, domain: [0, 100], series: series("Throttle", trace.throttle) },
    { id: "brake", label: "Brake", unit: "%", height: 50, step: true, domain: [0, 100], ticks: [0, 100], series: series("Brake", trace.brake) },
    { id: "gear", label: "Gear", unit: "", height: 60, step: true, domain: [0, 8], series: series("Gear", trace.gear) },
  ];
  return (
    <div className="grid gap-4">
      <Facts a={a} lap={lap} />
      <StackedChart label={`Lap ${lap} in detail: speed, throttle, brake and gear over distance`} x={trace.distance_m}
        xUnit="m" panels={panels} markers={a.zones.map((z) => ({ at: z.start_m, label: z.label }))} />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Fact label="Full throttle">{a.full_throttle_share == null ? "—" : `${Math.round(a.full_throttle_share * 100)}%`}</Fact>
        <Fact label="Braking events">{a.braking_events}</Fact>
        <Fact label="Max speed">{kmh(a.max_speed_kmh)}</Fact>
        <Fact label="Max RPM">{a.max_rpm == null ? "—" : `${formatCount(Math.round(a.max_rpm))} rpm`}</Fact>
      </dl>
      {a.zones.length > 0 && <Zones a={a} />}
      {a.limitations.length > 0 && (
        <details className="text-[13px] text-muted">
          <summary className="min-h-10 cursor-pointer py-2 font-medium text-accent-ink">Limitations</summary>
          <ul className="grid list-disc gap-1 pl-5">
            {a.limitations.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

export function LapAnalysisCard({ car, driver, lap, stateError }: DriverProps & { lap?: number; stateError?: unknown }) {
  const { sessionKey, state } = useDashboard();
  const analysis = useLapAnalysis(sessionKey, car, lap);
  const acronym = acronymOf(car, driver);
  const colour = teamColour(driver?.team_colour);

  const a = analysis.data;
  // The previous lap bridges a lap change, but never another driver's.
  const fresh = a !== undefined && a.lap.driver_number === car;
  let body;
  if (lap === undefined && stateError) {
    body = <ErrorState error={stateError} onRetry={stateError instanceof ApiError ? undefined : () => void state.refetch()} />;
  } else if (lap === undefined) {
    body = state.isPending ? <Skeleton className="h-96" label="Loading the lap analysis" />
      : <EmptyState title="No completed laps yet at this moment." />;
  } else if (analysis.isError) {
    const error = analysis.error;
    body = error instanceof ApiError && error.status === 404
      ? <EmptyState title={`${acronym} has no lap ${lap} in the data.`} />
      : <ErrorState error={error} onRetry={error instanceof ApiError ? undefined : () => void analysis.refetch()} />;
  } else if (!fresh) {
    body = <Skeleton className="h-96" label="Loading the lap analysis" />;
  } else {
    body = (
      <div aria-busy={analysis.isPlaceholderData} className={analysis.isPlaceholderData ? "opacity-60" : ""}>
        <Detail a={a} lap={lap} colour={colour} />
      </div>
    );
  }
  return (
    <Card title={lap === undefined ? "Lap analysis" : `Lap ${lap} in detail`} subtitle={`${acronym}, braking, throttle and gears`}
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>}
      actions={<AskAboutThis card="lap_analysis" lap={lap} driver={acronym} drivers={[car]}
        laps={lap === undefined ? undefined : [lap]} />}
      className="min-w-0">
      {body}
    </Card>
  );
}
