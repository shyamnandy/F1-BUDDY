/**
 * Data at a glance (phase 8 remaining pages): how many laps are clean, what happened in the race, what detection
 * found and how much telemetry backs it.
 */
import type { Pace, PeriodSpan, Severity } from "../../api/types";
import { TOP_ANOMALIES, useAnomalies, usePace, useSession } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { formatCount } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ErrorState } from "../ui/ErrorState";
import { KpiTile } from "../ui/KpiTile";
import { Skeleton } from "../ui/Skeleton";

const PERIOD_WORDS: Record<string, [string, string]> = {
  SC: ["Safety Car", "Safety Cars"], VSC: ["VSC", "VSCs"], RED: ["red flag", "red flags"],
};

/** "1 Safety Car · 1 VSC · 1 red flag", or "Green flag all race". */
function periodsDetail(periods: PeriodSpan[]): string {
  const parts = Object.entries(PERIOD_WORDS).flatMap(([type, [one, many]]) => {
    const n = periods.filter((p) => p.period_type === type).length;
    return n ? [`${n} ${n === 1 ? one : many}`] : [];
  });
  return parts.length ? parts.join(" · ") : "Green flag all race";
}

const SEVERITIES: Severity[] = ["high", "medium", "low"];

export function KpiCard() {
  const { sessionKey } = useDashboard();
  const pace = usePace(sessionKey);
  const session = useSession(sessionKey);
  const anomalies = useAnomalies(sessionKey, TOP_ANOMALIES);

  const failed = [pace, session, anomalies].find((q) => q.isError && !q.data);
  let body;
  if (failed) {
    body = <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
  } else if (!pace.data || !session.data || !anomalies.data) {
    body = <Skeleton className="h-40" label="Loading the data summary" />;
  } else {
    const { clean_laps: clean, total_laps: total }: Pace = pace.data;
    const summary = anomalies.data.last_completed_run?.summary;
    const bySeverity = summary?.by_severity;
    body = (
      <div className="grid grid-cols-2 gap-3">
        <KpiTile label="Clean laps" value={`${formatCount(clean)} of ${formatCount(total)}`}
          detail={`${total ? Math.round((clean / total) * 100) : 0}% of laps analysed`}
          badge={<Badge tone="derived">Derived</Badge>} />
        <KpiTile label="Race periods" value={String(session.data.periods.length)}
          detail={periodsDetail(session.data.periods)} />
        <KpiTile label="Anomalies" value={summary ? formatCount(summary.anomalies ?? 0) : "—"}
          detail={summary
            ? SEVERITIES.map((s) => `${bySeverity?.[s] ?? 0} ${s}`).join(" · ")
            : "Detection hasn't run"}
          badge={<Badge tone="derived">Derived</Badge>} />
        <KpiTile label="Telemetry samples" value={formatCount(session.data.telemetry_samples)}
          detail="Car data at about 3.7 Hz" />
      </div>
    );
  }
  return <Card title="Data at a glance" actions={<AskAboutThis card="kpis" />} className="min-w-0">{body}</Card>;
}
