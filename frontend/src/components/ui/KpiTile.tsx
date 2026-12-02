import type { ReactNode } from "react";

/** One headline number with its label, an optional muted detail line and an optional badge. */
export function KpiTile({ label, value, detail, badge }: { label: string; value: string; detail?: string; badge?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {badge}
      </div>
      <p className="tabular mt-1 text-[28px] font-semibold leading-tight">{value}</p>
      {detail && <p className="mt-0.5 text-[13px] text-muted">{detail}</p>}
    </div>
  );
}
