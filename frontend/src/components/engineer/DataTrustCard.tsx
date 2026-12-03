/**
 * Data trust (phase 8 remaining pages): is the pipeline up, how much arrived and was kept, when detection last ran,
 * and which numbers are official, derived or approximate.
 */
import { TOP_ANOMALIES, useAnomalies, useReplayStatus } from "../../hooks/queries";
import { useCut } from "../../state/view";
import { formatCount, formatDate } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { PipelineRows, Row } from "../PipelineStatus";
import { Card } from "../ui/Card";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const PROVENANCE = [
  "Lap and sector times, results, race control: official (OpenF1)",
  "Positions, gaps, pace stats, anomalies: derived from lap times and car data",
  "Distances along the lap: approximate, about 22 m at speed",
];

export function DataTrustCard() {
  const { sessionKey, cutoff } = useCut();  // Live mode: anomalies up to the lap on screen
  const replay = useReplayStatus();
  const anomalies = useAnomalies(sessionKey, TOP_ANOMALIES, cutoff);
  const status = replay.data;
  const progress = status?.progress;
  const failed = status?.consumer.failed_total;
  const run = anomalies.data?.last_completed_run;

  let counts;
  if (replay.isError && !status) counts = <ErrorState error={replay.error} onRetry={retryFor(replay)} />;
  else if (!status) counts = <Skeleton className="h-20" label="Loading the pipeline counts" />;
  else {
    counts = (
      <dl className="tabular divide-y divide-line">
        <Row label="Rows persisted" tone="neutral"
          value={progress ? `${formatCount(progress.inserted)} · ${formatCount(progress.duplicates)} duplicates · ${formatCount(progress.placeholders)} placeholders` : "—"} />
        <Row label="Failed messages" tone={failed ? "bad" : failed === 0 ? "good" : "neutral"}
          value={failed === null || failed === undefined ? "—" : formatCount(failed)} />
      </dl>
    );
  }

  let last;
  if (anomalies.isError && !anomalies.data) last = <ErrorState error={anomalies.error} onRetry={retryFor(anomalies)} />;
  else if (!anomalies.data) last = <Skeleton className="h-10" label="Loading the last detection" />;
  else {
    last = (
      <dl className="tabular">
        <Row label="Last detection" tone="neutral" value={run ? formatDate(run.finished_at) : "Not run"} />
      </dl>
    );
  }

  return (
    <Card title="Data trust" actions={<AskAboutThis card="data_trust" />} className="min-w-0">
      <PipelineRows />
      <div className="grid gap-2 border-t border-line pt-2">
        {counts}
        {last}
      </div>
      <ul className="mt-3 grid gap-1 text-[13px] text-muted">
        {PROVENANCE.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </Card>
  );
}
