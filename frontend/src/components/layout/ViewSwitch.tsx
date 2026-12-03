/**
 * Live / Full race (spec §7.4), in the top bar. Live shows the race only up to the lap on screen, as if it were still
 * running; Full race shows everything, the chequered flag included.
 */
import { useView, type View } from "../../state/view";
import { SegmentedControl } from "../ui/SegmentedControl";

const VIEWS: { value: View; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "full", label: "Full race" },
];

export function ViewSwitch() {
  const { view, setView } = useView();
  return <SegmentedControl label="View" options={VIEWS} value={view} onChange={setView} />;
}
