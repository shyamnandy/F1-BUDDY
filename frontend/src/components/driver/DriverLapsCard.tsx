/**
 * Laps (phase 8 remaining pages): every lap of the car with its sector times and whether it counts as clean, and
 * why not. Choosing a lap makes it the one analysed below. In Live mode only the laps run by the lap on screen.
 */
import { useMemo } from "react";

import { useLaps } from "../../hooks/queries";
import { cutLaps } from "../../state/cut";
import { useCut } from "../../state/view";
import { formatLapTime } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { acronymOf, statusText, type DriverProps } from "./shared";

const seconds = (s: number | null): string => (s === null ? "—" : s.toFixed(3));

const TH = "sticky top-0 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-muted";
const TD = "border-t border-line py-0.5 pr-3 text-[14px]";

/** `onPick` undefined (Live mode: the lap is the stream's) leaves the laps to read, not to choose. */
export function DriverLapsCard({ car, driver, lap, onPick }: DriverProps & { lap?: number; onPick?(lap: number): void }) {
  const { sessionKey, cutoff } = useCut();
  const query = useLaps(sessionKey, car);
  const data = useMemo(() => query.data && cutLaps(query.data, cutoff), [query.data, cutoff]);
  const laps = { ...query, data };

  let body;
  if (laps.isError) {
    body = <ErrorState error={laps.error} onRetry={retryFor(laps)} />;
  } else if (!laps.data) {
    body = <Skeleton className="h-64" label="Loading the laps" />;
  } else if (laps.data.length === 0) {
    body = <EmptyState title="No laps are stored for this car yet." />;
  } else {
    body = (
      <div className="max-h-[28rem] overflow-auto">
        <table className="tabular w-full border-collapse text-left">
          <caption className="sr-only">Laps</caption>
          <thead>
            <tr>
              {["Lap", "Time", "S1 (s)", "S2 (s)", "S3 (s)", "Status"].map((c) => (
                <th key={c} scope="col" className={TH}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {laps.data.map((l) => {
              const current = l.lap_number === lap;
              return (
                <tr key={l.lap_number} aria-current={current ? "true" : undefined}
                  onClick={onPick && (() => onPick(l.lap_number))}
                  className={`${onPick ? "cursor-pointer hover:bg-seg" : ""} ${current ? "bg-bubble shadow-[inset_3px_0_0_var(--fg)]" : ""} ${l.clean ? "" : "text-muted"}`}>
                  <td className={TD}>
                    {onPick ? (
                      <button type="button" aria-label={`Lap ${l.lap_number}`} onClick={(e) => { e.stopPropagation(); onPick(l.lap_number); }}
                        className="-ml-1.5 min-h-10 min-w-10 rounded-md px-1.5 text-left text-[15px] font-semibold text-fg hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                        {l.lap_number}
                      </button>
                    ) : (
                      <span className="inline-flex min-h-10 items-center text-[15px] font-semibold text-fg">{l.lap_number}</span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap ${l.clean ? "text-fg" : ""}`}>{formatLapTime(l.lap_duration)}</td>
                  <td className={TD}>{seconds(l.duration_sector_1)}</td>
                  <td className={TD}>{seconds(l.duration_sector_2)}</td>
                  <td className={TD}>{seconds(l.duration_sector_3)}</td>
                  <td className={`${TD} text-[13px]`}>{statusText(l)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <Card title="Laps" subtitle={onPick ? "Choose a lap to analyse it" : "The laps so far"} provenance={<Badge tone="official">Official times</Badge>}
      actions={<AskAboutThis card="driver_laps" driver={acronymOf(car, driver)} drivers={[car]} />} className="min-w-0">
      {body}
    </Card>
  );
}
