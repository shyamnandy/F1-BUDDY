import { ApiError } from "../api/client";
import { useHealth, useReplayStatus } from "../hooks/queries";
import { formatCount } from "../utils/format";

type Tone = "good" | "bad" | "neutral";

function Row({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  const dot = { good: "bg-emerald-400", bad: "bg-rose-500", neutral: "bg-zinc-500" }[tone];
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <dt className="text-sm text-zinc-400">{label}</dt>
      <dd className="flex items-center gap-2 text-sm">
        <span aria-hidden className={`h-2 w-2 rounded-full ${dot}`} />
        <span>{value}</span>
      </dd>
    </div>
  );
}

/** API, database, Kafka, consumer and producer at a glance, polled every 5 s (spec §13 Overview). */
export function PipelineStatus() {
  const health = useHealth();
  const replay = useReplayStatus();
  const status = replay.data;
  const lag = status ? Object.values(status.consumer.lag).reduce((a, b) => a + b, 0) : 0;
  const pending = health.isPending;
  // An HTTP error (e.g. 503) means the API answered and the database is down; a failed request means no API.
  const apiUnreachable = health.isError && !(health.error instanceof ApiError);

  return (
    <section aria-label="Pipeline status" className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-300">Pipeline</h2>
      <dl className="divide-y divide-zinc-800">
        <Row label="API" value={pending ? "Checking…" : apiUnreachable ? "Unreachable" : "Online"}
          tone={pending ? "neutral" : apiUnreachable ? "bad" : "good"} />
        <Row label="Database" value={pending ? "Checking…" : health.data ? "Online" : apiUnreachable ? "Unknown" : "Down"}
          tone={pending || apiUnreachable ? "neutral" : health.data ? "good" : "bad"} />
        <Row label="Kafka broker" value={status?.consumer.broker_connected ? "Connected" : status ? "Not reachable" : "—"}
          tone={status?.consumer.broker_connected ? "good" : status ? "bad" : "neutral"} />
        <Row label="Consumer" value={status?.consumer.alive ? `Online · lag ${formatCount(lag)}` : status ? "Offline" : "—"}
          tone={status?.consumer.alive ? "good" : status ? "bad" : "neutral"} />
        <Row label="Producer" value={status?.producer.alive ? `Online · ${status.producer.state ?? "idle"}` : status ? "Offline" : "—"}
          tone={status?.producer.alive ? "good" : status ? "bad" : "neutral"} />
      </dl>
      {status?.run && (
        <p className="mt-3 text-xs text-zinc-400">
          Latest replay {status.run.status.toLowerCase()} ·{" "}
          {formatCount(status.progress?.processed ?? 0)} events persisted of {formatCount(status.run.events_published)} published
          {status.run.error && <span className="block text-rose-400">{status.run.error}</span>}
        </p>
      )}
    </section>
  );
}
