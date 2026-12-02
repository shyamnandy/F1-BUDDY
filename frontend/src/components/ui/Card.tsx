import { useId, type ReactNode } from "react";

interface CardProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  provenance?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Surface for one dashboard section: title row, optional provenance badge and actions, then content. */
export function Card({ title, subtitle, actions, provenance, children, className = "" }: CardProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`rounded-xl border border-card-line bg-card p-4 text-fg shadow-card ${className}`}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 id={id} className="text-[17px] font-semibold leading-snug">
            {title}
          </h2>
          {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {provenance}
          {actions}
        </div>
      </header>
      {children}
    </section>
  );
}
