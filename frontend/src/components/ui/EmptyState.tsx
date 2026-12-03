import type { ReactNode } from "react";

export function EmptyState({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
      <p className="text-[15px] font-semibold text-fg">{title}</p>
      {children && <div className="text-[13px] text-muted">{children}</div>}
    </div>
  );
}
