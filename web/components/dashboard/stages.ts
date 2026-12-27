import type { Stage } from "@/lib/api";

export const STAGES: { id: Stage; label: string }[] = [
  { id: "REVIEWING", label: "Reviewing" },
  { id: "PREPARING", label: "Preparing bid" },
  { id: "SUBMITTED", label: "Submitted" },
  { id: "WON", label: "Won" },
  { id: "LOST", label: "Lost" },
];
