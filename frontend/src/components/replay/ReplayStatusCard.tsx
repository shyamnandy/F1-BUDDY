/**
 * Replay status (phase 8 remaining pages): the producer, the run in progress or the last one, how far its checkpoint
 * got, how many rows were kept against dropped as duplicates, and the consumer's lag. Polls through the hook (2 s
 * during a run). Also shown on the Admin page. On the Replay page, while no replay is under way, it links to the Admin
 * page to start one (or resume one that stopped before the flag).
 */
import { Link, useLocation } from "react-router";

import type { ReplayStatus } from "../../api/types";
import { isRunActive, useReplayStatus, useSessions } from "../../hooks/queries";
import { formatCount } from "../../utils/format";
import { sessionLabel } from "../../utils/labels";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Row } from "../PipelineStatus";
import { Card } from "../ui/Card";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { HistoricalReplayBadge } from "../ui/HistoricalReplayBadge";
import { Skeleton } from "../ui/Skeleton";

const STATUS_WORD: Record<string, string> = {
  STARTING: "Starting", RUNNING: "Running", PAUSED: "Paused", STOPPING: "Stopping", STOPPED: "Stopped",
  COMPLETED: "Completed", FAILED: "Failed", INTERRUPTED: "Interrupted",
};
const MODE_WORD: Record<string, string> = { paced: "Paced", backfill: "Backfill" };

const SECTION = "min-w-0 rounded-lg border border-line p-3";
const HEADING = "mb-1 text-[13px] font-semibold text-fg";

const clock = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("en-GB", { timeZone: "UTC" });
};

/** Inserted against duplicates as two labelled segments; the numbers are also written out beside it. */
function PersistedBar({ inserted, duplicates }: { inserted: number; duplicates: number }) {
  const total = inserted + duplicates;
  const share = total === 0 ? 0 : (inserted / total) * 100;
  return (
    <div className="mt-2">
      <div role="img" aria-label={`${formatCount(inserted)} inserted, ${formatCount(duplicates)} duplicates`}
        className="flex h-2.5 overflow-hidden rounded-full bg-seg">
        <div className="h-full bg-accent-fill" style={{ width: `${share}%` }} />
        <div className="h-full border-l border-card bg-muted" style={{ width: `${total === 0 ? 0 : 100 - share}%` }} />
      </div>
      <p className="tabular mt-1 flex justify-between text-[12px] text-muted">
        <span>Inserted {formatCount(inserted)}</span>
        <span>Duplicates {formatCount(duplicates)}</span>
      </p>
    </div>
  );
}

function Body({ status }: { status: ReplayStatus }) {
  const sessions = useSessions();
  const { producer, consumer, run, checkpoint, progress } = status;
  const session = run ? sessions.data?.items.find((s) => s.session_key === run.session_key) : undefined;
  const lagByPartition = Object.entries(consumer.lag);
  const lagTotal = lagByPartition.reduce((sum, [, n]) => sum + n, 0);

  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      <section aria-label="Producer" className={SECTION}>
        <h3 className={HEADING}>Producer</h3>
        <dl className="tabular divide-y divide-line">
          <Row label="Producer" tone={producer.alive ? "good" : "bad"} value={producer.alive ? "Online" : "Offline"} />
          <Row label="State" tone="neutral" value={producer.state ?? "—"} />
        </dl>
      </section>

      <section aria-label="Run" className={SECTION}>
        <h3 className={HEADING}>Run</h3>
        {run ? (
          <dl className="tabular divide-y divide-line">
            <Row label="Session" tone="neutral" value={session ? sessionLabel(session) : `Session ${run.session_key}`} />
            <Row label="Status" tone={run.status === "FAILED" ? "bad" : run.status === "RUNNING" ? "good" : "neutral"}
              value={STATUS_WORD[run.status] ?? run.status} />
            <Row label="Mode" tone="neutral" value={MODE_WORD[run.mode] ?? run.mode} />
            <Row label="Speed" tone="neutral"
              value={run.effective_speed === null ? "—" : `×${run.effective_speed.toFixed(1)}`} />
            <Row label="Events published" tone="neutral" value={formatCount(run.events_published)} />
            <Row label="Replay clock" tone="neutral" value={clock(status.replay_clock)} />
            {run.error && <p className="py-1.5 text-[13px] text-red">{run.error}</p>}
          </dl>
        ) : (
          <p className="py-2 text-[14px] text-muted">No replay has run yet.</p>
        )}
      </section>

      <section aria-label="Checkpoint" className={SECTION}>
        <h3 className={HEADING}>Checkpoint</h3>
        <dl className="tabular divide-y divide-line">
          <Row label="Phase" tone="neutral" value={checkpoint?.phase ?? "—"} />
          <Row label="Windows completed" tone="neutral" value={checkpoint ? formatCount(checkpoint.windows_completed) : "—"} />
          <Row label="Window end" tone="neutral" value={clock(checkpoint?.window_end)} />
        </dl>
      </section>

      <section aria-label="Persisted" className={SECTION}>
        <h3 className={HEADING}>Persisted</h3>
        <dl className="tabular divide-y divide-line">
          <Row label="Processed" tone="neutral" value={progress ? formatCount(progress.processed) : "—"} />
          <Row label="Inserted" tone="neutral" value={progress ? formatCount(progress.inserted) : "—"} />
          <Row label="Duplicates" tone="neutral" value={progress ? formatCount(progress.duplicates) : "—"} />
        </dl>
        {progress && <PersistedBar inserted={progress.inserted} duplicates={progress.duplicates} />}
      </section>

      <section aria-label="Consumer" className={`${SECTION} md:col-span-2`}>
        <h3 className={HEADING}>Consumer</h3>
        <dl className="tabular divide-y divide-line">
          <Row label="Consumer" tone={consumer.alive ? "good" : "bad"} value={consumer.alive ? "Online" : "Offline"} />
          <Row label="Lag, total" tone="neutral" value={formatCount(lagTotal)} />
          {lagByPartition.map(([partition, n]) => (
            <Row key={partition} label={`Lag, ${partition}`} tone="neutral" value={formatCount(n)} />
          ))}
          <Row label="Failed messages"
            tone={consumer.failed_total ? "bad" : consumer.failed_total === 0 ? "good" : "neutral"}
            value={consumer.failed_total === null ? "—" : formatCount(consumer.failed_total)} />
        </dl>
      </section>
    </div>
  );
}

const START = "inline-flex min-h-10 items-center rounded-full bg-accent-fill px-4 text-[14px] font-semibold text-white "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 "
  + "focus-visible:ring-offset-bg";
const RESUMABLE = new Set(["STOPPED", "FAILED", "INTERRUPTED"]);

/** To the Admin page (it asks for the password), keeping the race and view in the link. */
function StartLink({ status }: { status: ReplayStatus }) {
  const { search } = useLocation();
  const resumable = status.run !== null && RESUMABLE.has(status.run.status);
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
      <p className="min-w-0 flex-1 text-[14px] text-fg">
        {resumable ? "The last replay stopped before the flag. Resume it or start a new one from the Admin page."
          : "No replay is running. Start one from the Admin page to stream the race again."}
      </p>
      <Link to={{ pathname: "/admin", search }} className={START}>{resumable ? "Resume or restart" : "Start a replay"}</Link>
    </div>
  );
}

/** `offerStart`: link to the Admin page to start a replay while none is under way (the Replay page). */
export function ReplayStatusCard({ offerStart = false }: { offerStart?: boolean }) {
  const replay = useReplayStatus();
  const status = replay.data;

  let body;
  if (replay.isError && !status) {
    body = <ErrorState error={replay.error} onRetry={retryFor(replay)} />;
  } else if (!status) {
    body = <Skeleton className="h-48" label="Loading the replay status" />;
  } else {
    body = <Body status={status} />;
  }

  return (
    <Card title="Replay status" actions={<AskAboutThis card="replay_status" />} className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <HistoricalReplayBadge />
        <p className="text-[13px] text-muted">
          Historical replay, not live data. Races are replayed from recorded OpenF1 data.
        </p>
      </div>
      {offerStart && status && !isRunActive(status) && <StartLink status={status} />}
      {body}
    </Card>
  );
}
