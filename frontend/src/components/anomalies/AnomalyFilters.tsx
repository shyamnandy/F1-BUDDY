/** Filters for the anomaly list: a form (no Ask). Every change goes in the link and sends the list back to page 1. */
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

import { useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch } from "../../state/urlState";
import { ANOMALY_TYPES } from "../../utils/labels";
import { Card } from "../ui/Card";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Select } from "../ui/Select";
import { FILTER_KEYS, SEVERITIES, useAnomalyFilters } from "./filters";

const TOGGLE = "min-h-10 rounded-lg border border-field-line px-3 text-[14px] hover:bg-seg focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent aria-pressed:bg-bubble aria-pressed:font-semibold "
  + "aria-pressed:shadow-[inset_3px_0_0_var(--fg)]";
const FIELD = "min-h-10 rounded-lg border border-field-line bg-card px-2 text-[15px] focus-visible:outline-none "
  + "focus-visible:ring-2 focus-visible:ring-accent";
const LABEL = "grid gap-0.5 text-[12px] font-medium text-muted";

/** How long the Lap field waits after the last keystroke before the list is asked again. */
export const LAP_FILTER_DELAY_MS = 400;

const SEVERITY_LABEL = { high: "High", medium: "Medium", low: "Low" } as const;

export function AnomalyFilters() {
  const { sessionKey } = useDashboard();
  const roster = useDrivers(sessionKey);
  const update = useUpdateSearch();
  const { filters, active } = useAnomalyFilters();
  const { search } = useLocation();

  const [lapText, setLapText] = useState(filters.lap === undefined ? "" : String(filters.lap));
  const lapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelLap = () => { clearTimeout(lapTimer.current); lapTimer.current = undefined; };
  // The link changed (a shared link, Back, the header's controls, a page button, Clear filters): drop any pending
  // edit, which would write onto a stale query string, and show the link's lap. The field's own write lands here too
  // and shows the same lap.
  useEffect(() => {
    cancelLap();
    setLapText(filters.lap === undefined ? "" : String(filters.lap));
  }, [search]);  // eslint-disable-line react-hooks/exhaustive-deps -- re-sync on any link change, not on the lap alone
  useEffect(() => cancelLap, []);
  const write = (edit: (p: URLSearchParams) => void, replace = false) =>
    update((p) => { edit(p); p.delete("page"); }, { replace });
  const resetLap = () => { cancelLap(); setLapText(filters.lap === undefined ? "" : String(filters.lap)); };
  // Any change not from the Lap field drops a lap edit still waiting to be written.
  const change = (edit: (p: URLSearchParams) => void, replace = false) => { resetLap(); write(edit, replace); };
  const typeLap = (value: string) => {
    setLapText(value);
    cancelLap();
    lapTimer.current = setTimeout(() => {
      lapTimer.current = undefined;
      write((p) => {
        const n = Number(value);
        if (Number.isInteger(n) && n > 0) p.set("alap", String(n));
        else p.delete("alap");
      }, true);
    }, LAP_FILTER_DELAY_MS);
  };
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
            <Select label="Driver" value={filters.driver === undefined ? "" : String(filters.driver)}
              className="min-w-36"
              options={[
                { value: "", label: "All drivers" },
                ...(roster.data && filters.driver !== undefined
                  && !roster.data.some((d) => d.driver_number === filters.driver)
                  ? [{ value: String(filters.driver), label: `Car ${filters.driver} (not in this session)` }] : []),
                ...(roster.data ?? []).map((d) => ({ value: String(d.driver_number),
                  label: d.name_acronym ?? String(d.driver_number) })),
              ]}
              onChange={(v) => change((p) => (v ? p.set("adriver", v) : p.delete("adriver")))} />
          </label>
          <label className={LABEL}>
            Lap
            <input type="number" inputMode="numeric" min={1} value={lapText} className={`${FIELD} no-spin tabular w-24`}
              onChange={(e) => typeLap(e.target.value)} />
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
          <button type="button" onClick={() => change((p) => FILTER_KEYS.forEach((k) => p.delete(k)))}
            className="min-h-10 justify-self-start text-[14px] font-semibold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Clear filters
          </button>
        )}
      </div>
    </Card>
  );
}
