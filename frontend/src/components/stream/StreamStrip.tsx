/**
 * The stream strip (spec §7.2), now the top of the Replay page: four tiles that show the recorded race moving through the pipeline — the producer,
 * Kafka, the consumer's processed events and the analysis — from the public replay status (polled) and the
 * dashboard's lap. Every number is real: rates are the change between two polls over the time between them, and
 * idle means idle ("—", no sparkline). Colour marks the dot only; the words carry the meaning.
 */
import { useState } from "react";

import type { AnomalyFilters } from "../../hooks/queries";
import { isRunActive, useAnomalies, useReplayStatus } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { formatCount } from "../../utils/format";
import { pushSample, ratePerSecond, rateSeries, type RateSample } from "../../utils/streamRates";
import { DOT, type Tone } from "../PipelineStatus";

/** Just the latest detection run (its summary carries the count). */
const LATEST_RUN: AnomalyFilters = { types: [], severities: [], order: "time", limit: 1, offset: 0 };

const DASH = "—";

/** "4×", "0.5×". */
const speedLabel = (speed: number | null | undefined): string =>
  speed === null || speed === undefined ? DASH : `${Number(speed.toFixed(2))}× speed`;

function Sparkline({ rates }: { rates: number[] }) {
  if (rates.length < 2) return null;
  const top = Math.max(...rates, 1);
  const points = rates
    .map((rate, i) => `${(i / (rates.length - 1)) * 60 + 2},${18 - (rate / top) * 16}`)
    .join(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 64 20" className="h-4 w-14 shrink-0 text-accent-ink">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
        strokeLinecap="round" />
    </svg>
  );
}

function Tile({ label, value, tone, idle, children }:
  { label: string; value: string; tone: Tone; idle: boolean; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-card-line bg-card px-3 py-2.5 shadow-card">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{label}</p>
      <p className={`mt-1 flex items-baseline gap-2 text-[15px] font-semibold ${idle ? "text-muted" : "text-fg"}`}>
        <span aria-hidden="true" className={`size-2 shrink-0 translate-y-[-1px] rounded-full ${DOT[tone]}`} />
        <span className="tabular min-w-0 leading-snug">{value}</span>
      </p>
      <div className="tabular mt-0.5 flex min-h-5 items-center gap-2 text-[13px] text-muted">{children}</div>
    </div>
  );
}

export function StreamStrip() {
  const status = useReplayStatus();
  const { state } = useDashboard();
  const { sessionKey, cutoff } = useCut();
  const anomalies = useAnomalies(sessionKey, LATEST_RUN, cutoff).data;

  // One sample per poll that answered, kept across renders (adjusted during render, React's pattern for state
  // derived from a changing value).
  const [history, setHistory] = useState<{ at: number; samples: RateSample[] }>({ at: 0, samples: [] });
  if (status.data && status.dataUpdatedAt !== history.at) {
    setHistory({
      at: status.dataUpdatedAt,
      samples: pushSample(history.samples, status.data.consumer.processed_total, status.dataUpdatedAt),
    });
  }

  if (status.isError) {
    return (
      <section aria-label="Data stream" className="flex min-h-10 flex-wrap items-center gap-3 rounded-xl border border-card-line bg-card px-3 py-2 text-[13px]">
        <span aria-hidden="true" className={`size-2 rounded-full ${DOT.bad}`} />
        <span className="text-fg">Pipeline status unavailable</span>
        <button type="button" onClick={() => void status.refetch()}
          className="min-h-8 rounded-full border border-line px-3 font-semibold text-accent-ink hover:bg-bubble focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          Retry
        </button>
      </section>
    );
  }

  const data = status.data;
  const run = data?.run ?? null;
  const active = isRunActive(data);
  const paused = run?.status === "PAUSED";
  const idle = !active;  // paused counts as idle for rates: nothing flows
  const rate = idle ? null : ratePerSecond(history.samples);
  const rateText = rate === null ? DASH : `+${formatCount(Math.round(rate))}/s`;

  // Producer.
  let producer: { value: string; tone: Tone } = { value: DASH, tone: "neutral" };
  if (data) {
    if (!data.producer.alive) producer = { value: "Offline", tone: "bad" };
    else if (paused) producer = { value: "Paused", tone: "neutral" };
    else if (active) producer = { value: "Streaming", tone: "good" };
    else producer = { value: "Idle", tone: "neutral" };
  }

  // Kafka.
  const lag = data ? Object.values(data.consumer.lag).reduce((a, b) => a + b, 0) : 0;
  const broker = data?.consumer.broker_connected;
  // A consumer that has stopped heartbeating left its last lag behind: don't show it as live.
  const kafka: { value: string; tone: Tone } = data && !data.consumer.alive
    ? { value: "Consumer offline", tone: "bad" }
    : broker === true
    ? { value: `Lag ${formatCount(lag)} ${lag === 1 ? "msg" : "msgs"}`, tone: "good" }
    : broker === false ? { value: "Not reachable", tone: "bad" } : { value: DASH, tone: "neutral" };

  // Processed.
  const processed = data?.consumer.processed_total ?? null;
  const failed = data?.consumer.failed_total ?? 0;

  // Analysis.
  const race = state.data;
  const analysed = race && race.lap > 0 ? `Lap ${race.lap} of ${race.total_laps} analysed` : DASH;
  let detection = "Detection not run";
  if (anomalies?.latest_run?.status === "RUNNING") detection = "Detection running";
  else if (anomalies?.last_completed_run) {
    // The run's summary counts the whole race; in Live mode only the list's total is cut to the lap on screen.
    const count = cutoff !== undefined ? anomalies.total : anomalies.last_completed_run.summary.anomalies ?? anomalies.total;
    detection = `${formatCount(count)} ${count === 1 ? "anomaly" : "anomalies"}`;
  }

  return (
    <section aria-label="Data stream" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Tile label="Producer" value={producer.value} tone={producer.tone} idle={idle && !paused}>
        {active || paused ? speedLabel(run?.effective_speed) : DASH}
      </Tile>
      <Tile label="Kafka" value={kafka.value} tone={kafka.tone} idle={idle}>
        {!idle && <Sparkline rates={rateSeries(history.samples)} />}
        <span>{rate === null ? DASH : `${formatCount(Math.round(rate))}/s`}</span>
      </Tile>
      <Tile label="Processed" value={processed === null ? DASH : `${formatCount(processed)} events`}
        tone={processed === null ? "neutral" : "good"} idle={idle}>
        <span>{rateText}</span>
        {failed > 0 && <span className="text-fg">{`${formatCount(failed)} failed`}</span>}
      </Tile>
      <Tile label="Analysis" value={analysed} tone={race && race.lap > 0 ? "good" : "neutral"} idle={false}>
        {detection}
      </Tile>
    </section>
  );
}
