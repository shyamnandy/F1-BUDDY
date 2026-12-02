/**
 * Laps compared (phase 8 remaining pages): which two laps are being compared and why, how they differ over the lap, in
 * each sector and at the speed traps, and the settings that choose them. If the API refuses the settings, it says why here.
 */
import { useState } from "react";

import { ApiError } from "../../api/client";
import type { ComparedLap, ComparisonMode } from "../../api/types";
import { formatLapTime, formatTemp, tyreAge } from "../../utils/format";
import { reasonLabel } from "../../utils/labels";
import { speedDelta, timeDelta } from "../../utils/direction";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { TyreIcon } from "../race/TyreIcon";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ErrorState } from "../ui/ErrorState";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Skeleton } from "../ui/Skeleton";
import { lapsOf, type CompareProps } from "./shared";

const MODES: { value: ComparisonMode; label: string }[] = [
  { value: "fastest_clean", label: "Fastest clean" },
  { value: "same_lap", label: "Same lap" },
  { value: "median_clean", label: "Median clean" },
];

const INPUT = "tabular min-h-10 w-24 rounded-lg border border-field-line bg-card px-2 text-[15px] "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

interface Settings {
  mode: ComparisonMode;
  /** The link's `laps` as written ("30", "2-51"), if any. */
  laps?: string;
  /** The lap the dashboard is on, and the race's length: the defaults for the lap-based modes. */
  dashLap?: number;
  totalLaps?: number;
  onApply(mode: ComparisonMode, laps?: string): void;
}

const whole = (text: string): number | undefined => (/^\d+$/.test(text.trim()) && Number(text) > 0 ? Number(text) : undefined);

function Controls({ mode: current, laps, dashLap, totalLaps, onApply }: Settings) {
  const range = /^(\d+)-(\d+)$/.exec(laps ?? "");
  const [mode, setMode] = useState<ComparisonMode>(current);
  // Untouched inputs follow the defaults, which may only arrive after the first render (a direct load of the link).
  const [lapEdit, setLap] = useState<string>();
  const [fromEdit, setFrom] = useState<string>();
  const [toEdit, setTo] = useState<string>();
  const lap = lapEdit ?? String(whole(laps ?? "") ?? dashLap ?? "");
  const from = fromEdit ?? range?.[1] ?? "2";
  const to = toEdit ?? range?.[2] ?? String(totalLaps ?? "");
  const [problem, setProblem] = useState<string>();

  const apply = () => {
    setProblem(undefined);
    if (mode === "fastest_clean") return onApply(mode);
    if (mode === "same_lap") {
      const n = whole(lap);
      if (n === undefined) return setProblem("Enter a lap number.");
      return onApply(mode, String(n));
    }
    const f = whole(from);
    const t = whole(to);
    if (f === undefined || t === undefined || f > t) return setProblem("Enter a first lap that is no later than the last.");
    return onApply(mode, `${f}-${t}`);
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); apply(); }} className="flex flex-wrap items-end gap-3">
      <SegmentedControl label="Which laps" options={MODES} value={mode} onChange={setMode} />
      {mode === "same_lap" && (
        <label className="grid gap-0.5 text-[12px] font-medium text-muted">
          Lap number
          <input type="number" inputMode="numeric" min={1} value={lap} onChange={(e) => setLap(e.target.value)} className={INPUT} />
        </label>
      )}
      {mode === "median_clean" && (
        <>
          <label className="grid gap-0.5 text-[12px] font-medium text-muted">
            From lap
            <input type="number" inputMode="numeric" min={1} value={from} onChange={(e) => setFrom(e.target.value)} className={INPUT} />
          </label>
          <label className="grid gap-0.5 text-[12px] font-medium text-muted">
            To lap
            <input type="number" inputMode="numeric" min={1} value={to} onChange={(e) => setTo(e.target.value)} className={INPUT} />
          </label>
        </>
      )}
      <button type="submit"
        className="min-h-10 rounded-full bg-accent-fill px-4 text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
        Apply
      </button>
      {problem && <p role="alert" className="w-full text-[13px] text-muted">{problem}</p>}
    </form>
  );
}

function LapChip({ lap, colour }: { lap: ComparedLap; colour: string }) {
  const clean = lap.clean === true && lap.reasons.length === 0;
  return (
    <div className="min-w-0 rounded-lg border border-line p-3">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <span aria-hidden="true" className="h-4 w-[3px] shrink-0 rounded-full" style={{ backgroundColor: colour }} />
        {lap.acronym ?? lap.driver_number}
        <span className="tabular font-medium text-muted">Lap {lap.lap_number}</span>
      </p>
      <p className="tabular mt-1 text-[20px] font-semibold leading-tight">{formatLapTime(lap.lap_duration)}</p>
      <p className="mt-0.5 text-[13px] text-muted">
        {clean ? "Clean" : lap.reasons.length ? lap.reasons.map(reasonLabel).join(" · ") : "Left out"}
      </p>
      <p className="tabular mt-1 flex items-center gap-1.5 text-[13px] text-muted">
        <TyreIcon compound={lap.conditions.compound} age={lap.conditions.tyre_age_laps} />
        {lap.conditions.tyre_age_laps != null && <span>{tyreAge(lap.conditions.tyre_age_laps)}</span>}
        {lap.conditions.track_temperature_c != null && <span>· {formatTemp(lap.conditions.track_temperature_c)}</span>}
      </p>
    </div>
  );
}

export function LapsComparedCard({ props, settings }: { props: CompareProps; settings: Settings }) {
  const { query, a, b, ready } = props;
  const data = query.data;
  const current = data !== undefined && data.laps.a.driver_number === a.car && data.laps.b.driver_number === b.car;

  let body;
  if (!ready) {
    body = <p className="text-[14px] text-muted">Choose the laps to compare.</p>;
  } else if (query.isError) {
    const error = query.error;
    body = <ErrorState error={error} onRetry={error instanceof ApiError ? undefined : () => void query.refetch()} />;
  } else if (!current) {
    body = <Skeleton className="h-40" label="Loading the comparison" />;
  } else {
    const delta = data.lap_delta_s;
    const faster = delta === null || Number(Math.abs(delta).toFixed(3)) === 0 ? undefined : delta > 0 ? b.acronym : a.acronym;
    const gain = data.biggest_gains[0]?.label;
    const loss = data.biggest_losses[0]?.label;
    const parts = [
      gain && `Biggest gain for ${a.acronym}: ${gain}`,
      loss && `biggest loss: ${loss}`,
    ].filter(Boolean);
    const summary = [
      faster && `${faster} was ${Math.abs(delta as number).toFixed(3)} s faster over the lap.`,
      parts.length && `${parts.join("; ")}.`,
    ].filter(Boolean).join(" ");
    body = (
      <div className="grid gap-4" aria-busy={query.isPlaceholderData}>
        <div className="grid gap-3 sm:grid-cols-2">
          <LapChip lap={data.laps.a} colour={a.colour} />
          <LapChip lap={data.laps.b} colour={b.colour} />
        </div>
        <p className="text-[14px] text-muted">{data.laps.selection.charAt(0).toUpperCase() + data.laps.selection.slice(1)}</p>
        <p className="tabular text-[18px] font-semibold">Over the lap: {timeDelta(delta, a.acronym, b.acronym)}</p>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="text-[12px] font-medium text-muted">Sectors</dt>
            <dd className="tabular grid gap-0.5 text-[14px]">
              {data.sector_deltas_s.map((d, i) => <span key={i}>S{i + 1} {timeDelta(d, a.acronym, b.acronym)}</span>)}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-muted">Speed traps</dt>
            <dd className="tabular grid gap-0.5 text-[14px]">
              {Object.entries(data.speed_trap_deltas_kmh).map(([k, v]) => (
                <span key={k}>{k.toUpperCase()} {speedDelta(v, a.acronym, b.acronym)}</span>
              ))}
            </dd>
          </div>
        </dl>
        {summary && <p className="text-[15px] leading-relaxed">{summary}</p>}
        {data.limitations.length > 0 && (
          <details className="text-[13px] text-muted">
            <summary className="min-h-10 cursor-pointer py-2 font-medium text-accent-ink">Limitations</summary>
            <ul className="grid list-disc gap-1 pl-5">{data.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
          </details>
        )}
      </div>
    );
  }

  return (
    <Card title="Laps compared" subtitle={`${a.acronym} against ${b.acronym}`}
      provenance={<Badge tone="derived">Derived from lap times</Badge>}
      actions={<AskAboutThis card="comparison" driver={a.acronym} other={b.acronym} drivers={[a.car, b.car]}
        laps={lapsOf(data)} />}
      className="min-w-0">
      <div className="mb-4">
        <Controls key={`${settings.mode}|${settings.laps ?? ""}`} {...settings} />
      </div>
      {body}
    </Card>
  );
}
