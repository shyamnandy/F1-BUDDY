/**
 * The assistant on its own page (spec §13): the conversation centred in a card, with "Behind this answer" for the
 * chosen answer beside it from xl, and what the assistant can use below. The docked panel is gone here; the
 * conversation is the same one (it lives in the assistant state), so moving between the two loses nothing.
 */
import { useState } from "react";

import { Composer } from "../components/assistant/Composer";
import { Conversation } from "../components/assistant/Conversation";
import { Framing } from "../components/assistant/Framing";
import { BehindThisAnswer } from "../components/assistant/BehindThisAnswer";
import { TOOL_CATALOGUE } from "../components/assistant/labels";
import { traceView } from "../components/assistant/trace";
import { Card } from "../components/ui/Card";
import { Section } from "../components/ui/Section";
import { useDocked, useAssistant } from "../state/assistant";

const EMPTY_INSPECTOR = "Ask a question or pick an example to see how the answer is built.";

export function AssistantPage() {
  const { turns } = useAssistant();
  const wide = useDocked();  // from xl the inspector sits beside the conversation; below it answers fold inline
  // A pick holds only while no question has been asked since: a new answer is the one to inspect.
  const [picked, setPicked] = useState<{ id: string; count: number }>();
  const done = turns.filter((turn) => turn.status === "done");
  const chosen = picked && picked.count === turns.length ? done.find((turn) => turn.id === picked.id) : undefined;
  const selected = chosen ?? done.at(-1);
  const view = selected ? traceView(selected) : null;

  return (
    <Section eyebrow="Buddy" title="Ask about the race"
      lede="Answers come from the race data that has arrived; every number is checked against it.">
    <div className="grid min-w-0 content-start gap-4 col-span-full xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <Card title="Race assistant" className="mx-auto w-full max-w-3xl">
          <div className="-mt-2 mb-3 border-b border-line pb-3">
            <Framing />
          </div>
          <Conversation
            className="relative -mx-1 max-h-[60dvh] min-h-64 overflow-y-auto overscroll-contain px-1 py-1"
            onInspect={wide ? (id) => setPicked({ id, count: turns.length }) : undefined}
            selectedId={wide ? selected?.id : undefined} />
          <Composer className="mt-4 border-t border-line pt-3" />
        </Card>
        <Card title="What the assistant can use" className="mx-auto w-full max-w-3xl"
          subtitle="Every number in an answer comes from one of these tools or from the race data itself.">
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {TOOL_CATALOGUE.map((tool) => (
              <li key={tool.name}>
                <p className="text-[14px] font-medium leading-snug">{tool.label}</p>
                <p className="text-[13px] leading-snug text-muted">{tool.what}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line pt-3 text-[13px] leading-snug text-muted">
            Knowledge notes are curated background, never evidence: they explain a rule or a term, and no number in
            an answer is counted as checked because a note says it.
          </p>
        </Card>
      </div>
      {wide && (
        <div className="xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:rounded-2xl">
          <Card title="Behind this answer" subtitle={selected ? `For: ${selected.question}` : undefined}>
            {view
              ? <BehindThisAnswer view={view} expanded />
              : <p className="text-[14px] leading-snug text-muted">
                {selected ? "This answer has no pipeline details." : EMPTY_INSPECTOR}
              </p>}
          </Card>
        </div>
      )}
    </div>
    </Section>
  );
}
