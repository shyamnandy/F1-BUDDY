/**
 * A card that would give the finish away (spec §7.4: Result, Key takeaways, Highlights), as Live mode shows it: its
 * title, when it will be revealed, and the way to the full race.
 */
import { useView } from "../../state/view";
import { Card } from "./Card";

const LockIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-muted">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const BUTTON = "min-h-9 rounded-full border border-line px-3 text-[13px] font-semibold text-accent-ink "
  + "hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function LockedCard({ title }: { title: string }) {
  const { setView } = useView();
  return (
    <Card title={title}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <LockIcon />
        <p className="flex-1 text-[15px] text-fg">Revealed at the chequered flag</p>
        <button type="button" onClick={() => setView("full")} className={BUTTON}>Show full race</button>
      </div>
    </Card>
  );
}
