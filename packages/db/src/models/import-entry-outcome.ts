export const importEntryOutcomes = [
  "pending",
  "created",
  "merged",
  "skipped",
  "restored",
  "invalid",
  "failed",
] as const;
export type ImportEntryOutcome = (typeof importEntryOutcomes)[number];
