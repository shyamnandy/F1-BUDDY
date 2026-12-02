/** Corner by corner (phase 8 remaining pages): braking point, slowest speed and throttle pick-up at each braking zone. */
import { onsetDelta, pickupDelta, speedDelta } from "../../utils/direction";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { CompareBody, lapsOf, type CompareProps } from "./shared";

const metres = (v: number | null): string => (v === null ? "—" : String(Math.round(v)));
const speed = (v: number | null): string => (v === null ? "—" : v.toFixed(0));

export function CornersCard(props: CompareProps) {
  const { a, b, query } = props;
  const A = a.acronym;
  const B = b.acronym;
  const TH = "sticky top-0 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-muted";
  const TD = "border-t border-line py-1.5 pr-2 text-[14px] sm:pr-3 sm:whitespace-nowrap";
  // Below sm the raw A/B columns are hidden (the two deltas next to them say the same), so the table fits a phone.
  const RAW = new Set([1, 2, 4, 5]);
  const cls = (base: string, i: number) => (RAW.has(i) ? `${base} hidden sm:table-cell` : base);
  const columns = ["Corner", `Brake onset ${A} (m)`, `Brake onset ${B} (m)`, "Braking point", `Slowest ${A} (km/h)`,
    `Slowest ${B} (km/h)`, "Slowest speed", "Throttle pick-up"];
  return (
    <Card title="Corner by corner" subtitle={`Braking zones, ${A} against ${B}`}
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>}
      actions={<AskAboutThis card="comparison_corners" driver={A} other={B} drivers={[a.car, b.car]}
        laps={lapsOf(query.data)} />}
      className="min-w-0">
      <CompareBody props={props} height="h-48">
        {(data) => data.zones.length === 0 ? <EmptyState title="No braking zones were found on these laps." /> : (
          <div className="overflow-x-auto">
            <table className="tabular w-full border-collapse text-left">
              <caption className="sr-only">Corner by corner</caption>
              <thead>
                <tr>{columns.map((c, i) => <th key={c} scope="col" className={cls(TH, i)}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {data.zones.map((z) => (
                  <tr key={z.number}>
                    <th scope="row" className={`${TD} font-semibold`}>{z.label}</th>
                    <td className={cls(TD, 1)}>{metres(z.a.onset_m)}</td>
                    <td className={cls(TD, 2)}>{metres(z.b.onset_m)}</td>
                    <td className={TD}>{onsetDelta(z.deltas.onset_m, A, B)}</td>
                    <td className={cls(TD, 4)}>{speed(z.a.min_speed_kmh)}</td>
                    <td className={cls(TD, 5)}>{speed(z.b.min_speed_kmh)}</td>
                    <td className={TD}>{speedDelta(z.deltas.min_speed_kmh, A, B)}</td>
                    <td className={TD}>{pickupDelta(z.deltas.throttle_pickup_m, A, B)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CompareBody>
    </Card>
  );
}
