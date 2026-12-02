/** One line on the detection run behind the list: when it ran, what it covered, or that it is running or failed. */
import type { AnomalyList } from "../../api/types";
import { formatDate } from "../../utils/format";

export function RunStatusLine({ list }: { list: AnomalyList }) {
  const latest = list.latest_run;
  const done = list.last_completed_run;
  let text: string | undefined;
  if (latest?.status === "RUNNING") {
    text = "A detection run is in progress; results refresh when it finishes.";
  } else if (latest?.status === "FAILED") {
    text = `The latest detection run failed: ${latest.error ?? "no reason was recorded"}. `
      + (done ? "Showing the last completed run." : "No results yet.");
  } else if (done) {
    const s = done.summary;
    text = `Detection run ${formatDate(done.finished_at)} · ${s.laps_analysed ?? "—"} laps of `
      + `${s.drivers_analysed ?? "—"} drivers · method version ${done.method_version}`;
  }
  return text ? <p className="tabular mb-3 text-[13px] text-muted">{text}</p> : null;
}
