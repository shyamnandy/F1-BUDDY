/**
 * What the assistant is answering as, what it knows (Live mode: the race up to the lap on screen) and what it is
 * asked about, shown under the panel's title and on the full page.
 */
import type { Persona } from "../../api/types";
import { useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { usePersona } from "../../state/preferences";
import { useUrlState } from "../../state/urlState";
import { useView } from "../../state/view";
import { PERSONA_LABELS } from "./labels";
import { TEXT_BUTTON } from "./styles";

const other = (persona: Persona): Persona => (persona === "fan" ? "engineer" : "fan");

/** "2026 Baku Race · lap 30 · VER, RUS": the session, the dashboard's lap (none at lap 0) and the chosen cars. */
function useContextLine(): string | undefined {
  const { sessionKey, session, state } = useDashboard();
  const { drivers } = useUrlState();
  const roster = useDrivers(sessionKey).data;
  const detail = session.data;
  if (!detail) return undefined;
  const name = [detail.year, detail.location, detail.session_name].filter((part) => part !== null && part !== "")
    .join(" ");
  const lap = state.data?.lap;
  const cars = drivers.map((n) => roster?.find((d) => d.driver_number === n)?.name_acronym
    ?? state.data?.order.find((row) => row.driver_number === n)?.acronym ?? String(n));
  return [name, lap ? `lap ${lap}` : "", cars.join(", ")].filter(Boolean).join(" · ");
}

/** "Knows: up to lap 9 · Full race" in Live mode, "Knows: full race · Live" in Full race: the top bar's switch, mirrored. */
function Knows() {
  const { view, cutoff, pending, setView } = useView();
  if (pending) return null;
  return (
    <div data-testid="assistant-knows" className="flex flex-wrap items-center gap-x-2 text-[13px]">
      <span className="font-medium text-fg">{cutoff ? `Knows: up to lap ${cutoff}` : "Knows: full race"}</span>
      {cutoff !== undefined && (
        <button type="button" aria-label="Switch to the full race" onClick={() => setView("full")}
          className={TEXT_BUTTON}>
          Full race
        </button>
      )}
      {view === "full" && (
        <button type="button" aria-label="Switch to live" onClick={() => setView("live")} className={TEXT_BUTTON}>
          Live
        </button>
      )}
    </div>
  );
}

/** "Answering as: Fan" and the switch to the other persona, then "Asking about: ..." once the race is known. */
export function Framing() {
  const { persona, setPersona } = usePersona();
  const context = useContextLine();
  return (
    <div className="glass-bubble mt-3 grid gap-1.5 rounded-2xl px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-[13px]">
        <span className="font-semibold text-fg">{`Answering as: ${PERSONA_LABELS[persona]}`}</span>
        <button type="button" aria-label={`Switch to ${PERSONA_LABELS[other(persona)]}`}
          onClick={() => setPersona(other(persona))} className={TEXT_BUTTON}>
          Switch
        </button>
      </div>
      <Knows />
      {context && <p className="text-[12.5px] leading-snug text-muted">{`Asking about: ${context}`}</p>}
    </div>
  );
}
