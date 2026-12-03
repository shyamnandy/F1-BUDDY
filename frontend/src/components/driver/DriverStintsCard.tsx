/**
 * Stints (phase 8 remaining pages): each run on one set of tyres, with its clean laps, median clean lap and how the
 * lap times changed over it (fuel burn-off is mixed in, so wear is a trend, not a measurement).
 */
import { usePace } from "../../hooks/queries";
import { useCut } from "../../state/view";
import { formatLapTime } from "../../utils/format";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { TyreIcon } from "../race/TyreIcon";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { acronymOf, degradationText, stintRange, type DriverProps } from "./shared";

const TH = "pb-2 pr-3 text-left text-[12px] font-medium text-muted";
const TD = "border-t border-line py-1.5 pr-3 text-[14px]";

export function DriverStintsCard({ car, driver }: DriverProps) {
  const { sessionKey, cutoff } = useCut();
  const pace = usePace(sessionKey, cutoff);  // Live mode: the stints up to the lap on screen
  const row = pace.data?.drivers.find((d) => d.driver_number === car);

  let body;
  if (pace.isError) {
    body = <ErrorState error={pace.error} onRetry={retryFor(pace)} />;
  } else if (!pace.data) {
    body = <Skeleton className="h-40" label="Loading the stints" />;
  } else if (!row || row.stints.length === 0) {
    body = <EmptyState title="No tyre stints are recorded for this car." />;
  } else {
    body = (
      <>
        <div className="overflow-x-auto">
          <table className="tabular w-full border-collapse text-left">
            <caption className="sr-only">Stints</caption>
            <thead>
              <tr>
                <th scope="col" className={TH}>Tyre</th>
                <th scope="col" className={TH}>Laps</th>
                <th scope="col" className={TH}>Clean laps</th>
                <th scope="col" className={TH}>Median clean lap</th>
                <th scope="col" className={TH}>Tyre wear</th>
              </tr>
            </thead>
            <tbody>
              {row.stints.map((s, i) => (
                <tr key={s.stint_number ?? i}>
                  <td className={TD}><TyreIcon compound={s.compound} /></td>
                  <td className={`${TD} whitespace-nowrap`}>{stintRange(s)}</td>
                  <td className={TD}>{s.clean_laps}</td>
                  <td className={`${TD} whitespace-nowrap`}>{formatLapTime(s.median_clean_s)}</td>
                  <td className={`${TD} whitespace-nowrap`}>{degradationText(s.degradation_s_per_lap)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pace.data.provenance.degradation && (
          <p className="mt-3 text-[13px] text-muted">{pace.data.provenance.degradation}</p>
        )}
      </>
    );
  }
  return (
    <Card title="Stints" provenance={<Badge tone="derived">Derived from lap times</Badge>}
      actions={<AskAboutThis card="driver_stints" driver={acronymOf(car, driver, row)} drivers={[car]} />}
      className="min-w-0">
      {body}
    </Card>
  );
}
