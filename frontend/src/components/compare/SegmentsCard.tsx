/** Where the time went (phase 8 remaining pages): the stretches of the lap where the two cars gained and lost. */
import type { Segment } from "../../api/types";
import { timeDelta } from "../../utils/direction";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { CompareBody, kmRange, lapsOf, type CompareProps } from "./shared";

function SegmentList({ title, rows, a, b }: { title: string; rows: Segment[]; a: string; b: string }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-1 text-[14px] font-semibold">{title}</h3>
      {rows.length === 0 ? <p className="text-[14px] text-muted">None.</p> : (
        <ul className="grid gap-1">
          {rows.map((s) => (
            <li key={`${s.kind}-${s.start_m}`} className="tabular flex flex-wrap items-baseline gap-x-3 text-[14px]">
              <span className="font-semibold">{s.label}</span>
              <span className="text-[13px] text-muted">{kmRange(s.start_m, s.end_m)}</span>
              <span className="ml-auto">{timeDelta(s.time_delta_s, a, b)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SegmentsCard(props: CompareProps) {
  const { a, b, query } = props;
  const TH = "sticky top-0 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-muted";
  const TD = "border-t border-line py-1.5 pr-3 text-[14px] whitespace-nowrap";
  return (
    <Card title="Where the time went" subtitle={`Stretches of the lap, ${a.acronym} against ${b.acronym}`}
      provenance={<Badge tone="approximate">Distance from integrated speed, ±~22 m</Badge>}
      actions={<AskAboutThis card="comparison_segments" driver={a.acronym} other={b.acronym} drivers={[a.car, b.car]}
        laps={lapsOf(query.data)} />}
      className="min-w-0">
      <CompareBody props={props} height="h-48">
        {(data) => (
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <SegmentList title={`Biggest gains for ${a.acronym}`} rows={data.biggest_gains} a={a.acronym} b={b.acronym} />
              <SegmentList title={`Biggest losses for ${a.acronym}`} rows={data.biggest_losses} a={a.acronym} b={b.acronym} />
            </div>
            <details className="text-[14px]">
              <summary className="min-h-10 cursor-pointer py-2 font-medium text-accent-ink">All segments</summary>
              {data.segments.length === 0 ? <p className="py-2 text-muted">No segments were found on these laps.</p> : (
              <div className="max-h-80 overflow-auto">
                <table className="tabular w-full border-collapse text-left">
                  <caption className="sr-only">All segments</caption>
                  <thead>
                    <tr>{["Segment", "Where", "Difference"].map((c) => <th key={c} scope="col" className={TH}>{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {data.segments.map((s) => (
                      <tr key={`${s.kind}-${s.start_m}`}>
                        <th scope="row" className={`${TD} font-semibold`}>{s.label}</th>
                        <td className={TD}>{kmRange(s.start_m, s.end_m)}</td>
                        <td className={TD}>{timeDelta(s.time_delta_s, a.acronym, b.acronym)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
            </details>
          </div>
        )}
      </CompareBody>
    </Card>
  );
}
