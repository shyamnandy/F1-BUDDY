import type { TrackStatus } from "../../api/types";

// The status colours mark a bar or dot only: the words carry the meaning and stay in the text colour for contrast.
export const TRACK_STATUS: Record<TrackStatus["status"], { label: string; dot: string }> = {
  GREEN: { label: "Green flag", dot: "bg-green" },
  SC: { label: "Safety Car", dot: "bg-amber" },
  VSC: { label: "Virtual Safety Car", dot: "bg-amber" },
  RED: { label: "Red flag", dot: "bg-red" },
  CHEQUERED: { label: "Chequered flag", dot: "bg-fg" },
};
