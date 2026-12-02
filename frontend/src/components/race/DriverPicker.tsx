/**
 * A card that lists the session's cars as buttons: the way to pick a driver (or two, for a comparison) on the pages
 * that need one. Pressing a car adds or removes it in the link; a car the session doesn't have is dropped, so the
 * newly chosen one never sits behind it.
 */
import { useDrivers } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useUpdateSearch, useUrlState } from "../../state/urlState";
import { teamColour } from "../../utils/format";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

interface Props {
  title: string;
  reason?: string;
  count: 1 | 2;
  selected: number[];
}

const BUTTON = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-[15px] "
  + "hover:bg-seg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent "
  + "aria-pressed:bg-bubble aria-pressed:shadow-[inset_3px_0_0_var(--fg)]";

export function DriverPicker({ title, reason, count, selected }: Props) {
  const { sessionKey } = useDashboard();
  const roster = useDrivers(sessionKey);
  const { drivers } = useUrlState();
  const update = useUpdateSearch();

  const toggle = (n: number) => update((p) => {
    // Same as the header's menu (toggleDriver), but first dropping cars this session doesn't have.
    const known = drivers.filter((d) => roster.data?.some((r) => r.driver_number === d));
    const next = known.includes(n) ? known.filter((d) => d !== n) : [...known, n].slice(-count);
    if (next.length) p.set("drivers", next.join(","));
    else p.delete("drivers");
  }, { replace: false });

  let body;
  if (roster.isError) body = <ErrorState error={roster.error} onRetry={() => void roster.refetch()} />;
  else if (!roster.data) body = <Skeleton className="h-24" label="Loading the drivers" />;
  else if (roster.data.length === 0) body = <EmptyState title="No drivers are stored for this session yet." />;
  else {
    body = (
      <ul className="flex flex-wrap gap-2">
        {roster.data.map((d) => {
          const pressed = selected.includes(d.driver_number);
          return (
            <li key={d.driver_number}>
              <button type="button" aria-pressed={pressed} onClick={() => toggle(d.driver_number)} className={BUTTON}>
                <span aria-hidden="true" className="h-4 w-[3px] shrink-0 rounded-full"
                  style={{ backgroundColor: teamColour(d.team_colour) }} />
                <span className="font-semibold">{d.name_acronym ?? d.driver_number}</span>
                {d.full_name && <span className="hidden text-[13px] text-muted sm:inline">{d.full_name}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <Card title={title} subtitle={reason} className="min-w-0">
      {body}
    </Card>
  );
}
