/**
 * "Show as table": the same numbers a chart draws, as a table inside a <details>, so every chart has a
 * non-visual equivalent (global constraint). The first column labels each row.
 */
import type { ReactNode } from "react";

interface Props {
  caption: string;
  columns: string[];
  rows: ReactNode[][];
}

export function ChartTable({ caption, columns, rows }: Props) {
  return (
    <details className="mt-3 text-[14px]">
      <summary className="min-h-11 cursor-pointer select-none py-2.5 text-[14px] font-medium text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        Show as table
      </summary>
      <div className="max-h-80 overflow-auto">
        <table className="w-full tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col" className="sticky top-0 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-muted">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => j === 0
                  ? <th key={j} scope="row" className="border-t border-line py-1.5 pr-3 text-left font-semibold">{cell}</th>
                  : <td key={j} className="border-t border-line py-1.5 pr-3">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
