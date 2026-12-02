/** Filters for the anomaly list: a form (no Ask). Every change goes in the link and sends the list back to page 1. */
import { useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch } from "../../state/urlState";
import { ANOMALY_TYPES } from "../../utils/labels";
import { Card } from "../ui/Card";
import { SegmentedControl } from "../ui/SegmentedControl";
import { FILTER_KEYS, SEVERITIES, useAnomalyFilters } from "./filters";

const TOGGLE = "min-h-10 rounded-lg border border-field-line px-3 text-[14px] hover:bg-seg focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent aria-pressed:bg-bubble aria-pressed:font-semibold "
  + "aria-pressed:shadow-[inset_3px_0_0_var(--fg)]";
const FIELD = "min-h-10 rounded-lg border border-field-line bg-card px-2 text-[15px] focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent";
const LABEL = "grid gap-0.5 text-[12px] font-medium text-muted";

const SEVERITY_LABEL = { high: "High", medium: "Medium", low: "Low" } as const;

export function AnomalyFilters() {
  const { sessionKey } = useDashboard();
  const roster = useDrivers(sessionKey);
  const update = useUpdateSearch();
  const { filters, active } = useAnomalyFilters();

  const change = (edit: (p: URLSearchParams) => void, replace = false) =>
    update((p) => { edit(p); p.delete("page"); }, { replace });
  const setList = (key: string, current: string[], value: string) => change((p) => {
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    if (next.length) p.set(key, next.join(","));
    else p.delete(key);
  });

  return (
    <Card title="Filter anomalies" className="min-w-0">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className={LABEL}>
            Driver
            <select value={filters.driver ?? ""} className={FIELD}
              onChange={(e) => change((p) => (e.target.value ? p.set("adriver", e.target.value) : p.delete("adriver")))}>
              <option value="">All drivers</option>
              {roster.data?.map((d) => (
                <option key={d.driver_number} value={d.driver_number}>{d.name_acronym ?? d.driver_number}</option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            Lap
            <input type="number" inputMode="numeric" min={1} value={filters.lap ?? ""} className={`${FIELD} tabular w-24`}
              onChange={(e) => change((p) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n > 0) p.set("alap", String(n));
                else p.delete("alap");
              }, true)} />
          </label>
          <SegmentedControl label="Order" value={filters.order}
            options={[{ value: "time", label: "Newest first" }, { value: "severity", label: "Strongest first" }]}
            onChange={(order) => change((p) => (order === "time" ? p.delete("order") : p.set("order", order)))} />
        </div>
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
          {ANOMALY_TYPES.map((t) => (
            <button key={t.id} type="button" aria-pressed={filters.types.includes(t.id)} className={TOGGLE}
              onClick={() => setList("types", filters.types, t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Severity" className="flex flex-wrap gap-2">
          {SEVERITIES.map((s) => (
            <button key={s} type="button" aria-pressed={filters.severities.includes(s)} className={TOGGLE}
              onClick={() => setList("sev", filters.severities, s)}>
              {SEVERITY_LABEL[s]}
            </button>
          ))}
        </div>
        {(active || filters.order === "severity") && (
          <button type="button" onClick={() => update((p) => FILTER_KEYS.forEach((k) => p.delete(k)), { replace: false })}
            className="min-h-10 justify-self-start text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Clear filters
          </button>
        )}
      </div>
    </Card>
  );
}
