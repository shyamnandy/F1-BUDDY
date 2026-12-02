/** The anomalies of the last completed detection run: filtered, ordered and paged 25 at a time. */
import { Link, useLocation } from "react-router";

import { ApiError } from "../../api/client";
import type { AnomalyList } from "../../api/types";
import { useAnomalies, useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch } from "../../state/urlState";
import { teamColour } from "../../utils/format";
import { anomalyTypeLabel, formatAnomalyValue } from "../../utils/labels";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { SeverityBadge } from "../ui/SeverityBadge";
import { Skeleton } from "../ui/Skeleton";
import { useAnomalyFilters } from "./filters";
import { RunStatusLine } from "./RunStatusLine";

const TH = "sticky top-0 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-muted";
const TD = "border-t border-line py-2 pr-3 align-top text-[14px]";
const LINK = "rounded font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function Rows({ list }: { list: AnomalyList }) {
  const { sessionKey } = useDashboard();
  const roster = useDrivers(sessionKey).data;
  const { search } = useLocation();
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Anomalies</caption>
        <thead>
          <tr>
            {["Severity", "Driver and lap", "Type", "Observed against baseline", "Robust z", "Why"].map((c) => (
              <th key={c} scope="col" className={TH}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.items.map((a) => {
            const colour = teamColour(roster?.find((d) => d.driver_number === a.driver_number)?.team_colour);
            return (
              <tr key={a.anomaly_id}>
                <td className={`${TD} whitespace-nowrap`}><SeverityBadge severity={a.severity} /></td>
                <td className={`${TD} whitespace-nowrap`}>
                  <Link to={{ pathname: `/anomalies/${a.anomaly_id}`, search }} className={`${LINK} inline-flex min-h-9 items-center gap-2`}>
                    <span aria-hidden="true" className="h-4 w-[3px] shrink-0 rounded-full" style={{ backgroundColor: colour }} />
                    {a.acronym ?? a.driver_number}
                    {a.lap_number !== null && <span className="tabular font-medium text-muted">Lap {a.lap_number}</span>}
                  </Link>
                </td>
                <td className={TD}>{anomalyTypeLabel(a.anomaly_type)}</td>
                <td className={`${TD} tabular whitespace-nowrap`}>
                  {formatAnomalyValue(a.anomaly_type, a.observed_value)} vs {formatAnomalyValue(a.anomaly_type, a.baseline_value)}
                </td>
                <td className={`${TD} tabular`}>{a.robust_z === null ? "—" : a.robust_z.toFixed(1)}</td>
                <td className={`${TD} min-w-64`}><span className="line-clamp-2">{a.explanation}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AnomalyListCard() {
  const { sessionKey } = useDashboard();
  const { search } = useLocation();
  const update = useUpdateSearch();
  const { filters, page, active } = useAnomalyFilters();
  const anomalies = useAnomalies(sessionKey, filters);
  const list = anomalies.data;

  const goTo = (n: number) => update((p) => (n <= 1 ? p.delete("page") : p.set("page", String(n))), { replace: false });

  let body;
  if (!list && anomalies.isError) {
    body = <ErrorState error={anomalies.error} onRetry={anomalies.error instanceof ApiError ? undefined : () => void anomalies.refetch()} />;
  } else if (!list) {
    body = <Skeleton className="h-64" label="Loading the anomalies" />;
  } else if (!list.latest_run) {
    body = (
      <EmptyState title="Anomaly detection hasn't run for this session yet.">
        An admin can start it on the{" "}
        <Link to={{ pathname: "/admin", search }} className="font-semibold text-accent-ink hover:underline">Admin page</Link>.
      </EmptyState>
    );
  } else {
    const first = list.offset + 1;
    const last = list.offset + list.items.length;
    body = (
      <>
        <RunStatusLine list={list} />
        {anomalies.isError && (
          <p role="status" className="mb-3 text-[13px] text-muted">Couldn't refresh the list; showing the last results.</p>
        )}
        {list.items.length > 0 ? (
          <>
            <Rows list={list} />
            <div className="tabular mt-3 flex flex-wrap items-center justify-between gap-3 text-[14px]">
              <p>Showing {first}–{last} of {list.total}</p>
              <div className="flex gap-2">
                {[{ label: "Previous", disabled: page <= 1, to: page - 1 },
                  { label: "Next", disabled: last >= list.total, to: page + 1 }].map((b) => (
                  <button key={b.label} type="button" disabled={b.disabled} onClick={() => goTo(b.to)}
                    className="min-h-10 rounded-full border border-line px-4 font-semibold hover:bg-seg disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : list.offset > 0 && list.total > 0 ? (
          <EmptyState title="There are no results on this page.">
            <button type="button" onClick={() => goTo(1)} className="min-h-10 font-semibold text-accent-ink hover:underline">
              Back to the first page
            </button>
          </EmptyState>
        ) : !list.last_completed_run ? null : active ? (
          <EmptyState title="No anomalies match these filters." />
        ) : (
          <EmptyState title="The detector found no anomalies in this race." />
        )}
      </>
    );
  }
  return (
    <Card title="Anomalies" provenance={<Badge tone="derived">Derived from car data</Badge>}
      actions={<AskAboutThis card="anomaly_list" />} className="min-w-0">
      <div aria-busy={anomalies.isPlaceholderData} className={anomalies.isPlaceholderData ? "opacity-60" : ""}>{body}</div>
    </Card>
  );
}
