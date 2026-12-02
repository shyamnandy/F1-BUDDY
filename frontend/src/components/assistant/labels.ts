/** Plain-words labels for personas, tools and the pipeline's steps. */
import type { Persona, ProgressEvent } from "../../api/types";

export const PERSONA_LABELS: Record<Persona, string> = { fan: "Fan", engineer: "Race Engineer" };

/** The 15 tools the assistant can run: the name the model calls, a plain label, and what it gives the answer. */
export const TOOL_CATALOGUE: { name: string; label: string; what: string }[] = [
  { name: "get_race_result", label: "Race result", what: "The official classification: winner, gaps, retirements and points." },
  { name: "get_running_order", label: "Running order", what: "Positions, gaps, tyres and stops at the end of any lap." },
  { name: "get_race_control", label: "Race control", what: "Penalties, investigations, flags and Safety Car calls." },
  { name: "get_lap_times", label: "Lap times", what: "Lap times with clean-lap status, stints and compounds, for up to three drivers." },
  { name: "compare_drivers", label: "Driver comparison", what: "Two drivers' laps aligned by distance: where time was lost or gained." },
  { name: "analyze_lap", label: "Lap analysis", what: "One lap in detail: sectors, braking zones, throttle, gears and conditions." },
  { name: "analyze_speed", label: "Speed analysis", what: "Speed per lap from the car's telemetry, optionally against a second driver." },
  { name: "analyze_braking", label: "Braking analysis", what: "Braking per lap from the car's telemetry, optionally against a second driver." },
  { name: "analyze_throttle", label: "Throttle analysis", what: "Throttle use per lap from the car's telemetry, optionally against a second driver." },
  { name: "analyze_rpm", label: "RPM and gears", what: "Engine speed and gear use per lap, optionally against a second driver." },
  { name: "get_anomalies", label: "Anomalies", what: "Stored unusual-lap results, each against the driver's own clean laps." },
  { name: "analyze_race_event", label: "Safety Car impact", what: "Safety Car, VSC and red-flag periods: pace before and after, and pit stops." },
  { name: "lookup_knowledge", label: "F1 knowledge", what: "Curated background on rules and concepts; never used as evidence for numbers." },
  { name: "get_circuit_profile", label: "Circuit profile", what: "The circuit's layout: corners, straights and where time is made." },
  { name: "get_sector_benchmark", label: "Sector benchmark", what: "Each driver's sector times against the field's best." },
];

const TOOL_LABELS: Record<string, string> = Object.fromEntries(TOOL_CATALOGUE.map((tool) => [tool.name, tool.label]));

/** A tool's name in plain words: "get_race_result" -> "Race result"; others just lose their underscores. */
export const toolLabel = (name: string): string => TOOL_LABELS[name] ?? name.replace(/_/g, " ");

/** "A", "A and B", "A, B and C". */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** What the pipeline is doing at one step, for the live progress list. */
export function stepLabel(event: ProgressEvent): string {
  switch (event.step) {
    case "context": return "Reading the race context";
    case "model": return event.after_tools ? "Writing the answer" : "Choosing the tools to run";
    case "tools": return `Running ${joinList((event.tools ?? []).map(toolLabel))}`;
    case "grounding": return "Checking every number against the data";
    case "regenerate": {
      const n = event.unverified?.length ?? 0;
      return `Rewriting: ${n} ${n === 1 ? "number wasn't" : "numbers weren't"} in the data`;
    }
    case "switch": {
      const why = event.reason === "overloaded" ? " (model busy)" : event.reason === "quota" ? " (daily quota used)" : "";
      return `Switching to ${event.to ?? "another model"}${why}`;
    }
    case "wait": return `Waiting ${event.seconds ?? 0} s for the per-minute limit`;
  }
}
