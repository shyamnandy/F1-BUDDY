/** One anomaly in full: what was found, against what baseline, and the context the detector recorded. */
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";

import { ApiError } from "../../api/client";
import type { Anomaly } from "../../api/types";
import { useAnomaly } from "../../hooks/queries";
import { formatTemp, tyreAge } from "../../utils/format";
import { anomalyTypeLabel, flagLabel, formatAnomalyValue } from "../../utils/labels";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { TyreIcon } from "../race/TyreIcon";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { SeverityBadge } from "../ui/SeverityBadge";
import { Skeleton } from "../ui/Skeleton";

export const GONE = "This anomaly no longer exists. Results are replaced when detection runs again.";

export const titleOf = (a: Anomaly): string =>
  [anomalyTypeLabel(a.anomaly_type), a.acronym ?? String(a.driver_number), a.lap_number === null ? null : `Lap ${a.lap_number}`]
    .filter(Boolean).join(" · ");

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium text-muted">{label}</dt>
      <dd className="tabular mt-0.5 text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

function Detail({ a }: { a: Anomaly }) {
  const { search } = useLocation();
  const c = a.context;
  const cond = c.conditions;
  const drive = new URLSearchParams(search);
  drive.set("drivers", String(a.driver_number));
  if (a.lap_number !== null) drive.set("lap", String(a.lap_number));
  const hasDistance = a.start_distance_m !== null && a.end_distance_m !== null;
  return (
    <div className="grid gap-4">
      <p className="text-[16px] leading-relaxed">{a.explanation}</p>
      <dl aria-label="Anomaly facts" className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        <Fact label="Observed">{formatAnomalyValue(a.anomaly_type, a.observed_value)}</Fact>
        <Fact label="Baseline">{formatAnomalyValue(a.anomaly_type, a.baseline_value)}</Fact>
        <Fact label="Robust z">
          {a.robust_z === null ? "—" : a.robust_z.toFixed(1)}
          {c.threshold && <span className="block text-[13px] font-medium text-muted">{c.threshold}</span>}
        </Fact>
        <Fact label="Method">{a.method} · version {a.method_version}</Fact>
        {c.race_situation && <Fact label="Race situation">{c.race_situation}</Fact>}
        {c.where && c.where.length > 0 && <Fact label="Where">{c.where.join(", ")}</Fact>}
        {cond && (
          <Fact label="Conditions">
            <span className="flex flex-wrap items-center gap-1.5 text-[14px]">
              <TyreIcon compound={cond.compound} age={cond.tyre_age_laps} />
              {cond.tyre_age_laps != null && <span>{tyreAge(cond.tyre_age_laps)}</span>}
              {cond.track_temperature_c != null && <span>· {formatTemp(cond.track_temperature_c)}</span>}
            </span>
          </Fact>
        )}
        {c.flags && c.flags.length > 0 && <Fact label="Flags">{c.flags.map(flagLabel).join(" · ")}</Fact>}
        {hasDistance && (
          <Fact label="Distance">
            {((a.start_distance_m as number) / 1000).toFixed(2)}–{((a.end_distance_m as number) / 1000).toFixed(2)} km
          </Fact>
        )}
        <Fact label="Detection run">
          <span className="text-[13px] font-normal text-muted" title={a.detection_run_id}>{a.detection_run_id.slice(0, 8)}</span>
        </Fact>
      </dl>
      <Link to={{ pathname: "/driver", search: `?${drive.toString().replace(/%2C/gi, ",")}` }}
        className="inline-flex min-h-10 items-center justify-self-start text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {a.lap_number === null ? "Open the Driver page" : `Open lap ${a.lap_number} on the Driver page`}
      </Link>
    </div>
  );
}

export function AnomalyDetailCard({ id }: { id: string }) {
  const anomaly = useAnomaly(id);
  const a = anomaly.data;

  let body;
  if (anomaly.isError) {
    const error = anomaly.error;
    body = error instanceof ApiError && error.status === 404 ? <EmptyState title={GONE} />
      : <ErrorState error={error} onRetry={error instanceof ApiError ? undefined : () => void anomaly.refetch()} />;
  } else if (!a) {
    body = <Skeleton className="h-56" label="Loading the anomaly" />;
  } else {
    body = <Detail a={a} />;
  }
  const acronym = a?.acronym ?? String(a?.driver_number ?? "");
  return (
    <Card title={a ? titleOf(a) : "Anomaly"}
      provenance={a ? (
        <>
          <SeverityBadge severity={a.severity} />
          <Badge tone="derived" title="Robust z against the driver's own clean laps">Derived</Badge>
        </>
      ) : undefined}
      actions={a ? (
        <AskAboutThis card="anomaly_detail" drivers={[a.driver_number]} laps={a.lap_number === null ? undefined : [a.lap_number]}
          subject={`${acronym} ${anomalyTypeLabel(a.anomaly_type)}${a.lap_number === null ? "" : ` on lap ${a.lap_number}`}`} />
      ) : undefined}
      className="min-w-0">
      {body}
    </Card>
  );
}
