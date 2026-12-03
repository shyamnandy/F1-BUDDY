/**
 * A driver card with a dropdown (spec §7.5, §7.6): the acronym and a native select of the race's cars, the first
 * name, the surname large, the team, and the car number as a large faint watermark, over a soft gradient in the
 * team colour. The Driver page uses one; Compare puts two side by side. Text stays in the theme's text colours (the
 * gradient is faint), and the team colour shown as text or stripe is adjusted to contrast with the card.
 */
import type { Driver } from "../../api/types";
import { CARD_SURFACE, mix, readableOn } from "../../utils/colour";
import { teamColour } from "../../utils/format";

interface Props {
  roster: Driver[];
  value?: number;
  onChange(n: number): void;
  label: string;
  align?: "left" | "right";
  exclude?: number;
}

/** "Max VERSTAPPEN" → ["Max", "Verstappen"]: OpenF1 writes the surname in capitals. */
export function splitName(fullName: string | null): { first: string; last: string } {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  let cut = words.length;
  while (cut > 0 && /^[^a-z]+$/.test(words[cut - 1]) && /[A-Z]/.test(words[cut - 1])) cut -= 1;
  if (cut === words.length || cut === 0) {
    // No capitalised surname to go by: the last word is the surname.
    return { first: words.slice(0, -1).join(" "), last: words[words.length - 1] ?? "" };
  }
  const title = (w: string) => w.charAt(0) + w.slice(1).toLowerCase();
  return { first: words.slice(0, cut).join(" "), last: words.slice(cut).map(title).join(" ") };
}

const optionLabel = (d: Driver): string => `${d.driver_number} ${d.name_acronym ?? ""}`.trim();

const SELECT = "min-h-10 max-w-full rounded-lg border border-field-line bg-card px-2.5 text-[13px] font-semibold "
  + "text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** How strongly the team colour tints the card where the acronym sits (the gradient's start). */
const TINT = 0.22;

/**
 * The team colour for text and stripes in each theme: at least 3:1 (large text) against the card as tinted by the
 * team colour itself, with a little margin for rounding.
 */
export function teamTones(hex: string): { light: string; dark: string } {
  return {
    light: readableOn(hex, mix(hex, CARD_SURFACE.light, TINT), 3.1),
    dark: readableOn(hex, mix(hex, CARD_SURFACE.dark, TINT), 3.1),
  };
}

const TEAM_TEXT = "text-(--team-light) dark:text-(--team-dark)";
const TEAM_FILL = "bg-(--team-light) dark:bg-(--team-dark)";

const WATERMARK = "tabular pointer-events-none absolute -bottom-6 select-none text-[120px] font-black leading-none "
  + "text-fg opacity-[0.07]";

export function DriverCardSelect({ roster, value, onChange, label, align = "left", exclude }: Props) {
  const driver = roster.find((d) => d.driver_number === value);
  // The team colour as text or stripe, adjusted to contrast with the card in each theme (CSS picks one).
  const hex = teamColour(driver?.team_colour);
  const { light, dark } = teamTones(hex);
  const tones = { "--team-light": light, "--team-dark": dark } as React.CSSProperties;
  const name = splitName(driver?.full_name ?? null);
  const right = align === "right";
  const options = roster.filter((d) => d.driver_number !== exclude);

  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl border border-card-line bg-card p-4 shadow-card"
      style={driver ? {
        ...tones,
        backgroundImage: `linear-gradient(${right ? "225deg" : "135deg"}, `
          + `color-mix(in srgb, ${hex} ${TINT * 100}%, transparent), transparent 70%)`,
      } : undefined}>
      {driver && (
        <span aria-hidden="true"
          className={`${WATERMARK} ${right ? "left-2" : "right-2"}`}>
          {driver.driver_number}
        </span>
      )}
      <div className={`relative flex flex-wrap items-center gap-3 ${right ? "flex-row-reverse" : ""}`}>
        {driver && (
          <span className={`text-[20px] font-black tracking-wide ${TEAM_TEXT}`}>
            {driver.name_acronym ?? driver.driver_number}
          </span>
        )}
        <select aria-label={label} className={SELECT} value={value === undefined || !driver ? "" : String(value)}
          onChange={(e) => {
            if (e.target.value) onChange(Number(e.target.value));
          }}>
          {!driver && <option value="">Pick a car</option>}
          {options.map((d) => (
            <option key={d.driver_number} value={d.driver_number}>{optionLabel(d)}</option>
          ))}
        </select>
      </div>
      <div className={`relative mt-3 ${right ? "text-right" : ""}`}>
        {driver ? (
          <>
            {name.first && <p className="text-[15px] text-muted">{name.first}</p>}
            <p className="text-[30px] font-bold leading-tight tracking-tight">{name.last}</p>
            {driver.team_name && (
              <p className={`mt-1 flex items-center gap-2 text-[13px] font-semibold ${right ? "justify-end" : ""}`}>
                <span aria-hidden="true" className={`h-3.5 w-[3px] rounded-full ${TEAM_FILL}`} />
                {driver.team_name}
              </p>
            )}
          </>
        ) : (
          <p className="text-[15px] text-muted">Choose a driver</p>
        )}
      </div>
    </div>
  );
}
