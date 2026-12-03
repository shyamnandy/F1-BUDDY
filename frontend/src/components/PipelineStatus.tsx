import { ApiError } from "../api/client";
import { useHealth, useReplayStatus } from "../hooks/queries";
import { formatCount } from "../utils/format";

export type Tone = "good" | "bad" | "neutral";

// Status colours mark the dot only: the words carry the meaning and stay in text-fg for contrast.
export const DOT: Record<Tone, string> = { good: "bg-green", bad: "bg-red", neutral: "bg-muted" };

export function Row({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 py-1.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="flex items-center gap-2 text-[15px] text-fg">
        <span aria-hidden="true" className={`size-2 rounded-full ${DOT[tone]}`} />
        <span>{value}</span>
      </dd>
    </div>
  );
}

/** The five status rows (API, database, Kafka, consumer, producer), polled every 5 s. */
export function PipelineRows() {
  const health = useHealth();
  const status = useReplayStatus().data;
  const lag = status ? Object.values(status.consumer.lag).reduce((a, b) => a + b, 0) : 0;
  const pending = health.isPending;
  // An HTTP error (e.g. 503) means the API answered and the database is down; a failed request means no API.
  const apiUnreachable = health.isError && !(health.error instanceof ApiError);
  const broker = status?.consumer.broker_connected;
  const consumer = status?.consumer.alive;
  const producer = status?.producer.alive;

  return (
    <dl className="tabular divide-y divide-line">
      <Row label="API" value={pending ? "Checking…" : apiUnreachable ? "Unreachable" : "Online"}
        tone={pending ? "neutral" : apiUnreachable ? "bad" : "good"} />
      <Row label="Database"
        value={pending ? "Checking…" : health.data ? "Online" : apiUnreachable ? "Unknown" : "Down"}
        tone={pending || apiUnreachable ? "neutral" : health.data ? "good" : "bad"} />
      <Row label="Kafka broker" value={broker ? "Connected" : status ? "Not reachable" : "—"}
        tone={broker ? "good" : status ? "bad" : "neutral"} />
      <Row label="Consumer" value={consumer ? `Online · lag ${formatCount(lag)}` : status ? "Offline" : "—"}
        tone={consumer ? "good" : status ? "bad" : "neutral"} />
      <Row label="Producer"
        value={producer ? `Online · ${status?.producer.state ?? "idle"}` : status ? "Offline" : "—"}
        tone={producer ? "good" : status ? "bad" : "neutral"} />
    </dl>
  );
}
