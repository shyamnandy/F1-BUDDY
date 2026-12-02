/**
 * A card's shortcut to the assistant (spec §13): asks the question the card maps to (cardAsks.ts). While another answer
 * is on its way it just opens the panel, so the user sees why nothing new was asked. Without an assistant (a card
 * rendered on its own) it renders nothing.
 */
import type { CardId } from "../../api/types";
import { useOptionalAssistant } from "../../state/assistant";
import { CARD_ASKS, CARD_TITLES } from "./cardAsks";

const BUTTON = "inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line px-3 text-[13px] "
  + "font-semibold text-accent-ink transition-colors hover:bg-bubble active:scale-[0.98] "
  + "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export const Sparkle = ({ className = "size-3.5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className={`shrink-0 ${className}`}>
    <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
    <path d="M12.5 10c.15 1.4.8 2.05 2 2.25-1.2.2-1.85.85-2 2.25-.15-1.4-.8-2.05-2-2.25 1.2-.2 1.85-.85 2-2.25Z" />
  </svg>
);

interface AskAboutThisProps {
  card: CardId;
  lap?: number;  // fills the question, and (for lap-bound cards) is what the question is about
  driver?: string;
  other?: string;  // the second driver of a comparison
  subject?: string;  // what an anomaly question is about
  drivers?: number[];  // sent instead of the header's drivers
  laps?: number[];  // the laps the question is about, sent with it
}

export function AskAboutThis({ card, lap, driver, other, subject, drivers, laps }: AskAboutThisProps) {
  const assistant = useOptionalAssistant();
  if (!assistant) return null;
  const { pending, ask, setOpen } = assistant;
  const { question, atLap, withDrivers } = CARD_ASKS[card];
  return (
    <button type="button" aria-label={`Ask the assistant about ${CARD_TITLES[card]}`} className={BUTTON}
      onClick={() => (pending ? setOpen(true) : ask(question({ lap, driver, other, subject }), { card, atLap, withDrivers, drivers, laps }))}>
      <Sparkle />
      Ask about this
    </button>
  );
}
