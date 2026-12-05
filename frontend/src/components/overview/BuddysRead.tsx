/**
 * The espresso contrast panel that closes both Overviews (spec §7.5): the takeaways for the persona, and the orange
 * button that brings up the assistant.
 */
import type { Persona } from "../../api/types";
import { useSummonAssistant } from "../../state/assistant";
import { ORANGE_BUTTON } from "../layout/TopNav";
import { Cell } from "../ui/Cell";
import { ContrastPanel } from "../ui/Section";
import { TakeawaysCard } from "./TakeawaysCard";

export function BuddysRead({ persona }: { persona: Persona }) {
  const summon = useSummonAssistant();
  return (
    <ContrastPanel eyebrow="Buddy's read" title="What the data says"
      lede="The race's turning points, read from the data that has arrived so far."
      actions={<button type="button" onClick={summon} className={ORANGE_BUTTON}>Ask Buddy about this race</button>}>
      <Cell wide><TakeawaysCard persona={persona} surface="none" /></Cell>
    </ContrastPanel>
  );
}
