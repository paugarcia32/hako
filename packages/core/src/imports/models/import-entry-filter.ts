import type { ImportEntryOutcome } from "@hako/db";

export type ImportEntryFilter = {
  outcome?: ImportEntryOutcome;
  cursor?: string;
  limit?: number;
};
