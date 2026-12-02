/**
 * Data at a glance (phase 8 remaining pages): how many laps are clean, what happened in the race, what detection
 * found and how much telemetry backs it.
 */
import type { PeriodSpan, Severity } from "../../api/types";
import { TOP_ANOMALIES, useAnomalies, usePace, useSession } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { formatCount } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ErrorState, RETRY_BUTTON, retryFor } from "../ui/ErrorState";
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

const COULDNT_LOAD = "Couldn't load";
const SEVERITIES: Severity[] = ["high", "medium", "low"];

export function KpiCard() {
  const { sessionKey } = useDashboard();
  const pace = usePace(sessionKey);
  const session = useSession(sessionKey);
  const anomalies = useAnomalies(sessionKey, TOP_ANOMALIES);

  const sources = [pace, session, anomalies];
  const failedSources = sources.filter((q) => q.isError && !q.data);
  const retryable = failedSources.filter((q) => retryFor(q));
  const retryAll = retryable.length ? () => retryable.forEach((q) => void q.refetch()) : undefined;
  let body;
  if (failedSources.length === sources.length) {
    body = <ErrorState error={failedSources[0].error} onRetry={retryAll} />;
  } else if (sources.some((q) => !q.data && !q.isError)) {
    body = <Skeleton className="h-40" label="Loading the data summary" />;
  } else {
    const summary = anomalies.data?.last_completed_run?.summary;
    const bySeverity = summary?.by_severity;
    body = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {pace.data
            ? <KpiTile label="Clean laps" value={`${formatCount(pace.data.clean_laps)} of ${formatCount(pace.data.total_laps)}`}
                detail={`${pace.data.total_laps ? Math.round((pace.data.clean_laps / pace.data.total_laps) * 100) : 0}% of laps analysed`}
                badge={<Badge tone="derived">Derived</Badge>} />
            : <KpiTile label="Clean laps" value="—" detail={COULDNT_LOAD} />}
          {session.data
            ? <KpiTile label="Race periods" value={String(session.data.periods.length)} detail={periodsDetail(session.data.periods)} />
            : <KpiTile label="Race periods" value="—" detail={COULDNT_LOAD} />}
          {anomalies.data
            ? <KpiTile label="Anomalies" value={summary ? formatCount(summary.anomalies ?? 0) : "—"}
                detail={summary
                  ? SEVERITIES.map((s) => `${bySeverity?.[s] ?? 0} ${s}`).join(" · ")
                  : "Detection hasn't run"}
                badge={<Badge tone="derived">Derived</Badge>} />
            : <KpiTile label="Anomalies" value="—" detail={COULDNT_LOAD} />}
          {session.data
            ? <KpiTile label="Telemetry samples" value={formatCount(session.data.telemetry_samples)} detail="Car data at about 3.7 Hz" />
            : <KpiTile label="Telemetry samples" value="—" detail={COULDNT_LOAD} />}
        </div>
        {failedSources.length > 0 && (
          <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-[15px] text-fg">
            <p>Some figures couldn't load.</p>
            {retryAll && (
              <button type="button" onClick={retryAll} className={RETRY_BUTTON}>
                Try again
              </button>
            )}
          </div>
        )}
      </>
    );
  }
  return <Card title="Data at a glance" actions={<AskAboutThis card="kpis" />} className="min-w-0">{body}</Card>;
}
