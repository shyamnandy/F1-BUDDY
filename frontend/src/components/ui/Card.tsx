import { useId, type ReactNode } from "react";

interface CardProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  provenance?: ReactNode;
  children: ReactNode;
  className?: string;
  /** card: the light inner surface on a section panel; none: no surface, colours inherited (in the contrast panel). */
  surface?: "card" | "none";
}

/** One card inside a section: title row (a level-3 heading), optional provenance badge and actions, then content. */
export function Card({ title, subtitle, actions, provenance, children, className = "", surface = "card" }: CardProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`${surface === "card" ? "rounded-2xl bg-card p-5 text-fg shadow-card" : ""} ${className}`}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 id={id} className="text-[16px] font-medium leading-snug tracking-[-0.005em]">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-[13px] opacity-70">{subtitle}</p>}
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
