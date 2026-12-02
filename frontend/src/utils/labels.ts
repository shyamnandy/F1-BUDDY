/** Plain-English names for the API's reason, flag and anomaly-type codes. */
import type { SessionSummary } from "../api/types";

const REASONS: Record<string, string> = {
  lap_1: "Lap 1",
  pit_out_lap: "Pit out-lap",
  in_lap: "Pit in-lap",
  "race_period:SC": "Safety Car",
  "race_period:VSC": "Virtual Safety Car",
  "race_period:RED": "Red flag",
  no_lap_time: "No lap time",
  telemetry_incomplete: "Telemetry incomplete",
};

export const reasonLabel = (reason: string): string => REASONS[reason] ?? reason;

const FLAGS: Record<string, string> = { slower_than_107pct: "Slower than 107%" };

export const flagLabel = (flag: string): string => FLAGS[flag] ?? flag;

export const ANOMALY_TYPES = [
  { id: "lap_time_outlier", label: "Lap time outlier", unit: "s" },
  { id: "speed_deficit", label: "Speed deficit", unit: "km/h" },
  { id: "braking_onset_shift", label: "Braking point shift", unit: "m" },
  { id: "rpm_per_gear", label: "RPM in gear", unit: "rpm" },
  { id: "throttle_irregularity", label: "Throttle irregularity", unit: "lifts" },
] as const;

export const anomalyTypeLabel = (id: string): string => ANOMALY_TYPES.find((t) => t.id === id)?.label ?? id;

/** A value in its type's unit: seconds to 3 dp, km/h and m to 1 dp, rpm and lifts whole. "—" without one. */
export function formatAnomalyValue(type: string, value: number | null): string {
  if (value === null) return "—";
  switch (ANOMALY_TYPES.find((t) => t.id === type)?.unit) {
    case "s": return `${value.toFixed(3)} s`;
    case "km/h": return `${value.toFixed(1)} km/h`;
    case "m": return `${value.toFixed(1)} m`;
    case "rpm": return `${Math.round(value).toLocaleString("en-US")} rpm`;
    case "lifts": return `${Math.round(value)} ${Math.round(value) === 1 ? "lift" : "lifts"}`;
    default: return String(value);
  }
}

/** "2026 Baku · Race". */
export const sessionLabel = (s: SessionSummary): string =>
  [[s.year, s.location].filter((part) => part !== null).join(" "), s.session_name].filter(Boolean).join(" · ");
