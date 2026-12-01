import { teamColour } from "../../utils/format";

interface Props {
  acronym: string;
  colour: string | null | undefined;
  onRemove?: () => void;
}

export function DriverChip({ acronym, colour, onRemove }: Props) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-2 pr-1 text-[13px] font-semibold text-fg">
      <span aria-hidden="true" className="h-4 w-1 rounded-full" style={{ background: teamColour(colour) }} />
      {acronym}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${acronym}`}
          onClick={onRemove}
          className="inline-flex size-6 items-center justify-center rounded-full text-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </span>
  );
}
