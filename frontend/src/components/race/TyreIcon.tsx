import { tyreAge } from "../../utils/format";

const COMPOUNDS: Record<string, { letter: string; name: string; colour: string }> = {
  SOFT: { letter: "S", name: "Soft", colour: "var(--tyre-soft)" },
  MEDIUM: { letter: "M", name: "Medium", colour: "var(--tyre-medium)" },
  HARD: { letter: "H", name: "Hard", colour: "var(--tyre-hard)" },
  INTERMEDIATE: { letter: "I", name: "Intermediate", colour: "var(--tyre-inter)" },
  WET: { letter: "W", name: "Wet", colour: "var(--tyre-wet)" },
};

/** Compound disc. The letter and aria-label carry the meaning, so colour is never the only cue. */
export function TyreIcon({ compound, age }: { compound: string | null | undefined; age?: number | null }) {
  const known = compound ? COMPOUNDS[compound.toUpperCase()] : undefined;
  const label = known
    ? `${known.name} tyre${age != null ? `, ${tyreAge(age)}` : ""}`
    : "Unknown tyre";
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium leading-none"
      style={{
        background: known?.colour ?? "var(--seg)",
        color: "#111",
        boxShadow: "0 0 0 1px var(--muted)",
      }}
    >
      {known?.letter ?? "?"}
    </span>
  );
}
