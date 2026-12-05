/**
 * Tyre strategy (phase 8 slice 2A): one track per car, in official order, with a segment per stint in its tyre
 * colour and the compound letter inside (never colour alone). A retired car's track ends at its last lap.
 */
import { useMemo } from "react";
import type { ProgressDriver, StintBar } from "../../api/types";
import { useRaceProgress } from "../../hooks/queries";
import { cutProgress } from "../../state/cut";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { isOut, label } from "./emphasis";

const COMPOUNDS: Record<string, { letter: string; name: string; colour: string }> = {
  SOFT: { letter: "S", name: "Soft", colour: "var(--tyre-soft)" },
  MEDIUM: { letter: "M", name: "Medium", colour: "var(--tyre-medium)" },
  HARD: { letter: "H", name: "Hard", colour: "var(--tyre-hard)" },
  INTERMEDIATE: { letter: "I", name: "Intermediate", colour: "var(--tyre-inter)" },
  WET: { letter: "W", name: "Wet", colour: "var(--tyre-wet)" },
};
const compoundOf = (s: StintBar) => (s.compound ? COMPOUNDS[s.compound.toUpperCase()] : undefined);

/** Stints that began within the laps stored so far (mid-replay the API still lists later stops). */
const drawn = (d: ProgressDriver): StintBar[] => d.stints.filter((s) => s.lap_start <= d.last_lap);

/** A stint's last lap: its own, else (still running) the car's last completed lap; never past that lap. */
const endOf = (s: StintBar, d: ProgressDriver): number => Math.min(s.lap_end ?? d.last_lap, d.last_lap);

/** "RUS: Medium laps 1–31, Soft laps 32–51", with " · OUT" for a retired car. */
export function stintsLabel(d: ProgressDriver): string {
  const parts = drawn(d).map((s) => `${compoundOf(s)?.name ?? "Unknown"} laps ${s.lap_start}–${endOf(s, d)}`);
  return `${label(d)}: ${parts.join(", ")}${isOut(d) ? " · OUT" : ""}`;
}

function Track({ driver, total, lap }: { driver: ProgressDriver; total: number; lap?: number }) {
  const pct = (n: number) => `${(n / total) * 100}%`;
  return (
    <div role="img" aria-label={stintsLabel(driver)} className="grid grid-cols-[3rem_1fr_2.5rem] items-center gap-2">
      <span aria-hidden className="text-[13px] font-medium">{label(driver)}</span>
      <div aria-hidden className="relative h-6 rounded-md bg-seg">
        {drawn(driver).map((s) => {
          const known = compoundOf(s);
          const end = endOf(s, driver);
          return (
            <span key={`${s.lap_start}-${s.compound}`}
              className="absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-md text-[11px] font-medium leading-none"
              style={{ left: pct(s.lap_start - 1), width: pct(Math.max(end - s.lap_start + 1, 0)),
                background: known?.colour ?? "var(--seg)", color: "#111",
                boxShadow: "inset 0 0 0 1px var(--muted)" }}>
              {known?.letter ?? "?"}
            </span>
          );
        })}
        {lap !== undefined && (
          <span className="absolute inset-y-[-3px] w-0.5 rounded-full bg-fg" style={{ left: pct(lap - 0.5) }} />
        )}
      </div>
      <span aria-hidden className="text-[12px] font-medium text-muted">{isOut(driver) ? "OUT" : ""}</span>
    </div>
  );
}

export function TyreStrategyCard() {
  const { state } = useDashboard();
  const { sessionKey, cutoff } = useCut();
  const query = useRaceProgress(sessionKey);
  // Live mode: drawn only to the lap on screen, cars in their order at that lap (spec §7.4).
  const data = useMemo(() => query.data && cutProgress(query.data, cutoff), [query.data, cutoff]);
  const progress = { ...query, data };
  const lap = state.data?.lap;

  let body;
  if (progress.isError) {
    body = <ErrorState error={progress.error} onRetry={retryFor(progress)} />;
  } else if (!progress.data) {
    body = <Skeleton className="h-72" label="Loading the tyre strategies" />;
  } else if (progress.data.drivers.length === 0) {
    body = <EmptyState title="No tyre data for this race yet." />;
  } else {
    const total = progress.data.total_laps;
    body = (
      <div className="tabular grid gap-1.5">
        {progress.data.drivers.map((d) => (
          <Track key={d.driver_number} driver={d} total={total} lap={lap} />
        ))}
        <p className="mt-1 text-[12px] text-muted">
          Compounds: S soft, M medium, H hard, I intermediate, W wet. The bar marks the dashboard's lap.
        </p>
      </div>
    );
  }
  return (
    <Card title="Tyre strategy" actions={<AskAboutThis card="tyre_strategy" />} subtitle={cutoff ? `Stints by lap, in order at lap ${cutoff}` : "Stints by lap, in finishing order"}
      provenance={<Badge tone="official">Official</Badge>}>
      {body}
    </Card>
  );
}
