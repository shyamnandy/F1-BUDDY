/** The anomaly list's filters, kept in the link so a filtered view can be shared: adriver, alap, types, sev, order, page. */
import { useMemo } from "react";
import { useLocation } from "react-router";

import type { AnomalyFilters } from "../../hooks/queries";
import { ANOMALY_TYPES } from "../../utils/labels";

export const PAGE_SIZE = 25;
export const SEVERITIES = ["high", "medium", "low"] as const;
export const FILTER_KEYS = ["adriver", "alap", "types", "sev", "order", "page"] as const;

const positive = (raw: string | null): number | undefined =>
  raw !== null && /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : undefined;

const pick = (raw: string | null, allowed: readonly string[]): string[] =>
  (raw ?? "").split(",").filter((v) => allowed.includes(v));

export interface ParsedFilters {
  filters: AnomalyFilters;
  page: number;
  /** Anything narrowing the list (the order and page don't). */
  active: boolean;
}

export function parseFilters(search: string): ParsedFilters {
  const p = new URLSearchParams(search);
  const page = positive(p.get("page")) ?? 1;
  const filters: AnomalyFilters = {
    driver: positive(p.get("adriver")),
    lap: positive(p.get("alap")),
    types: pick(p.get("types"), ANOMALY_TYPES.map((t) => t.id)),
    severities: pick(p.get("sev"), SEVERITIES),
    order: p.get("order") === "severity" ? "severity" : "time",
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };
  const active = filters.driver !== undefined || filters.lap !== undefined || filters.types.length > 0
    || filters.severities.length > 0;
  return { filters, page, active };
}

export function useAnomalyFilters(): ParsedFilters {
  const { search } = useLocation();
  return useMemo(() => parseFilters(search), [search]);
}
