/** Overview (spec §13): the Fan page by default, the Race Engineer page when the header switch says so. */
import { usePersona } from "../state/preferences";
import { EngineerOverview } from "./EngineerOverview";
import { FanOverview } from "./FanOverview";

export function Overview() {
  const { persona } = usePersona();
  return persona === "engineer" ? <EngineerOverview /> : <FanOverview />;
}
