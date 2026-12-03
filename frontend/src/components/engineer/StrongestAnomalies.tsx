/**
 * Strongest anomalies (phase 8 remaining pages): the five highest-severity findings of the last completed detection
 * run, each a link to its page. Says plainly when detection hasn't run, is running, failed, or found nothing.
 */
import { Link, useLocation } from "react-router";

import type { AnomalyList } from "../../api/types";
import { TOP_ANOMALIES, useAnomalies } from "../../hooks/queries";
import { useCut } from "../../state/view";
import { anomalyTypeLabel } from "../../utils/labels";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { SeverityBadge } from "../ui/SeverityBadge";
import { Skeleton } from "../ui/Skeleton";

/** The text up to the first full stop (the explanations are a sentence or two). */
const firstSentence = (text: string): string => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

function Empty({ list }: { list: AnomalyList }) {
  const run = list.latest_run;
  if (!list.last_completed_run) {
    return (
      <EmptyState title="Detection hasn't run for this session yet.">
        {run?.status === "RUNNING" && <p>A detection run is in progress.</p>}
        {run?.status === "FAILED" && <p>The latest detection run failed.</p>}
      </EmptyState>
    );
  }
  return <EmptyState title="The detector found no anomalies in this race." />;
}

export function StrongestAnomalies() {
  const { sessionKey, cutoff } = useCut();  // Live mode: anomalies up to the lap on screen
  const { search } = useLocation();
  const anomalies = useAnomalies(sessionKey, TOP_ANOMALIES, cutoff);
  const list = anomalies.data;

  let body;
  if (!list && anomalies.isError) {
    body = <ErrorState error={anomalies.error} onRetry={retryFor(anomalies)} />;
  } else if (!list) {
    body = <Skeleton className="h-48" label="Loading the strongest anomalies" />;
  } else if (list.items.length === 0 || !list.last_completed_run) {
    body = <Empty list={list} />;
  } else {
    body = (
      <ul className="grid gap-1">
        {list.items.map((a) => (
          <li key={a.anomaly_id}>
            <Link to={{ pathname: `/anomalies/${a.anomaly_id}`, search }}
              className="grid min-h-11 gap-0.5 rounded-lg px-2 py-2 hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">
                <SeverityBadge severity={a.severity} />
                <span className="text-[15px] font-semibold">{a.acronym ?? a.driver_number}</span>
                {a.lap_number !== null && <span className="tabular text-muted">Lap {a.lap_number}</span>}
                <span className="text-muted">{anomalyTypeLabel(a.anomaly_type)}</span>
              </span>
              <span className="text-[14px] leading-snug text-fg">{firstSentence(a.explanation)}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  const failedAfterResults = list?.latest_run?.status === "FAILED" && list.last_completed_run;
  return (
    <Card title="Strongest anomalies" provenance={<Badge tone="derived">Derived from car data</Badge>}
      actions={<AskAboutThis card="strongest_anomalies" />} className="min-w-0">
      {body}
      {failedAfterResults && (
        <p className="mt-2 text-[13px] text-muted">The latest detection run failed; showing the last completed run.</p>
      )}
      <Link to={{ pathname: "/anomalies", search }}
        className="mt-3 inline-flex min-h-10 items-center text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        All anomalies
      </Link>
    </Card>
  );
}
