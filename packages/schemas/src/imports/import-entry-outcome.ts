import { z } from "zod";

export const importEntryOutcomes = [
  "pending",
  "created",
  "merged",
  "skipped",
  "restored",
  "invalid",
  "failed",
] as const;
export const ImportEntryOutcome = z.enum(importEntryOutcomes);
export type ImportEntryOutcome = z.infer<typeof ImportEntryOutcome>;
