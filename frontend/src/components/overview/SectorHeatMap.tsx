/**
 * Sector heat map (phase 8 slice 2A): each driver's best time per sector, shaded by the gap to the field's best on
 * a one-hue ramp (--heat into the card). The shade only reinforces the number: the time is always printed, and the
 * field best also says "Fastest" (screen readers) with a visible marker.
 */
import { useState } from "react";

import type { SectorDriver, Sectors } from "../../api/types";
import { useSectors } from "../../hooks/queries";
import { useCut } from "../../state/view";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const STEPS = 5;  // 0 = at the best (no tint) ... 4 = the slowest in the field
const who = (d: SectorDriver): string => d.acronym ?? String(d.driver_number);
const seconds = (v: number | null): string => (v === null ? "—" : v.toFixed(3));

const MIN_LAPS = 10;  // cars with fewer representative laps (early retirements) don't set the scale

/**
 * The gap that earns the darkest step: the 90th percentile of the field's gaps (cars with at least MIN_LAPS laps),
 * and never under 1.5% of the best time, so a slow outlier can't flatten everyone else into the lightest steps.
 */
function ceiling(gaps: number[], best: number): number {
  const sorted = [...gaps].sort((a, b) => a - b);
  const p90 = sorted.length ? sorted[Math.ceil(0.9 * sorted.length) - 1] : 0;
  return Math.max(p90, best * 0.015);
}

/** 0 = the field best, up to STEPS - 1 for a gap at or beyond the ceiling; any real gap is at least step 1. */
function heatStep(gap: number, top: number): number {
  return gap <= 0 ? 0 : Math.min(STEPS - 1, Math.max(1, Math.ceil((gap / top) * (STEPS - 1))));
}

/** --heat mixed into the card: linear in 5 steps, step 0 untinted. */
const shade = (step: number): string | undefined =>
  step === 0 ? undefined : `color-mix(in srgb, var(--heat) ${(step / (STEPS - 1)) * 100}%, var(--card))`;

const TH = "pb-2 pr-2 text-left text-[12px] font-medium text-muted";
const TD = "border-t border-line px-1.5 py-1.5 text-[14px]";

function Table({ data, medians }: { data: Sectors; medians: boolean }) {
  const best = [1, 2, 3].map((n) => data.field_best.find((b) => b.sector === n)?.time_s ?? null);
  const tops = [0, 1, 2].map((i) => {
    const b = best[i];
    if (b === null) return 0;
    const gaps = data.drivers.filter((d) => d.laps_used >= MIN_LAPS && d.best[i] != null)
      .map((d) => (d.best[i] as number) - b);
    return ceiling(gaps, b);
  });
  return (
    <div className="overflow-x-auto">
      <table className="tabular w-full">
        <caption className="sr-only">Best sector times and top speed per driver</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>Driver</th>
            <th scope="col" className={TH}>S1</th>
            <th scope="col" className={TH}>S2</th>
            <th scope="col" className={TH}>S3</th>
            <th scope="col" className={TH}>Top speed (km/h)</th>
          </tr>
        </thead>
        <tbody>
          {data.drivers.flatMap((d) => {
            const rows = [
              <tr key={d.driver_number}>
                <th scope="row" className={`${TD} text-left font-semibold`}>{who(d)}</th>
                {[0, 1, 2].map((i) => {
                  const t = d.best[i] ?? null;
                  const gap = t !== null && best[i] !== null ? t - (best[i] as number) : 0;
                  const step = heatStep(gap, tops[i]);
                  const isBest = t !== null && best[i] !== null && t === best[i];
                  return (
                    <td key={i} className={TD} data-heat={step} style={{ background: shade(step) }}>
                      {seconds(t)}
                      {isBest && (<><span className="sr-only"> Fastest</span><span aria-hidden> ●</span></>)}
                    </td>
                  );
                })}
                <td className={TD}>{d.top_speed_kmh !== null ? d.top_speed_kmh : "—"}</td>
              </tr>,
            ];
            if (medians) {
              rows.push(
                <tr key={`${d.driver_number}-median`} className="text-muted">
                  <th scope="row" className={`${TD} text-left text-[13px] font-normal`}>{who(d)} median</th>
                  {[0, 1, 2].map((i) => <td key={i} className={`${TD} text-[13px]`}>{seconds(d.median[i] ?? null)}</td>)}
                  <td className={TD} />
                </tr>,
              );
            }
            return rows;
          })}
        </tbody>
      </table>
    </div>
  );
}

export function SectorHeatMap() {
  const { sessionKey, cutoff } = useCut();
  const sectors = useSectors(sessionKey, cutoff);  // Live mode: over the laps up to the one on screen
  const [medians, setMedians] = useState(false);

  let body;
  if (sectors.isError) {
    body = <ErrorState error={sectors.error} onRetry={retryFor(sectors)} />;
  } else if (!sectors.data) {
    body = <Skeleton className="h-72" label="Loading the sector times" />;
  } else if (sectors.data.drivers.length === 0) {
    body = <EmptyState title="No sector times for this race yet." />;
  } else {
    body = (
      <div className="grid gap-3">
        <button type="button" aria-pressed={medians} onClick={() => setMedians(!medians)}
          className="min-h-11 self-start rounded-full bg-seg px-4 text-[15px] font-semibold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          Show medians
        </button>
        <Table data={sectors.data} medians={medians} />
        <p className="text-[12px] text-muted">
          ● marks the fastest time in the field. More strongly shaded cells are further from it.
          {" "}{sectors.data.provenance.sectors}
        </p>
      </div>
    );
  }
  return (
    <Card title="Sector times" actions={<AskAboutThis card="sectors" />} subtitle="Best of each driver's representative laps"
      provenance={<Badge tone="official">Official</Badge>}>
      {body}
    </Card>
  );
}
