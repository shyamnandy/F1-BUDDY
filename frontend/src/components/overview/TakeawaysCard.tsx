/**
 * Key takeaways (phase 8 slice 2A): a few plain sentences about the race, each a button that moves the dashboard
 * to the lap and cars it is about. Each carries where it comes from.
 */
import type { Persona } from "../../api/types";
import { useTakeaways } from "../../hooks/queries";
import { useDashboard } from "../../state/dashboard";
import { useCut } from "../../state/view";
import { useEvidence } from "../../state/evidence";
import { AskAboutThis } from "../assistant/AskAboutThis";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { LockedCard } from "../ui/LockedCard";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState, retryFor } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

export const SOURCE_LABEL = { official: "Official", derived: "Derived from lap times" } as const;

/** Live mode before the flag: locked (the takeaways are about the whole race), and nothing is fetched. */
export function TakeawaysCard({ persona, surface }: { persona: Persona; surface?: "card" | "none" }) {
  return useCut().locked ? <LockedCard title="Key takeaways" /> : <TakeawaysBody persona={persona} surface={surface} />;
}

function TakeawaysBody({ persona, surface }: { persona: Persona; surface?: "card" | "none" }) {
  const { sessionKey } = useDashboard();
  const takeaways = useTakeaways(sessionKey, persona);
  const follow = useEvidence();

  let body;
  if (takeaways.isError) {
    body = <ErrorState error={takeaways.error} onRetry={retryFor(takeaways)} />;
  } else if (!takeaways.data) {
    body = <Skeleton className="h-48" label="Loading the key takeaways" />;
  } else if (takeaways.data.items.length === 0) {
    body = <EmptyState title="No takeaways for this race yet." />;
  } else {
    body = (
      <ul className="grid gap-1">
        {takeaways.data.items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => follow(item.evidence)}
              className="flex min-h-11 w-full flex-col items-start gap-1 rounded-lg px-2 py-2 text-left hover:bg-current/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span className="text-[15px] leading-snug">{item.text}</span>
              <Badge tone={item.provenance === "official" ? "official" : "derived"}>
                {SOURCE_LABEL[item.provenance]}
              </Badge>
            </button>
          </li>
        ))}
      </ul>
    );
  }
  return <Card title="Key takeaways" surface={surface} actions={<AskAboutThis card="takeaways" />} subtitle="Select one to see it in the race">{body}</Card>;
}
