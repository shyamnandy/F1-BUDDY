import type { ReactNode } from "react";

import { SignalRings } from "./SignalRings";

type Tone = "accent" | "muted" | "live";

/**
 * A small uppercase label led by a dot (spec §7.2). `accent`: an orange dot with a soft halo; `muted`: a quiet dot;
 * `live`: the orange dot inside signal rings that pulse, with the "live-signal" test id and a spoken "Replay playing".
 */
export function Eyebrow({ children, tone = "accent", className = "" }:
  { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <p className={`flex min-w-0 items-center gap-2.5 text-[11.5px] font-medium uppercase tracking-[0.08em] ${className}`}>
      {tone === "live" ? (
        <span data-testid="live-signal" className="relative inline-flex size-3.5 shrink-0 items-center justify-center">
          <SignalRings active className="absolute size-10 max-w-none" />
          <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
          <span className="sr-only">Replay playing</span>
        </span>
      ) : (
        <span aria-hidden="true" className={`inline-flex size-3.5 shrink-0 items-center justify-center rounded-full ${
          tone === "accent" ? "bg-accent/25" : ""}`}>
          <span className={`size-2 rounded-full ${tone === "accent" ? "bg-accent" : "bg-dot"}`} />
        </span>
      )}
      <span className="min-w-0 truncate">{children}</span>
    </p>
  );
}
