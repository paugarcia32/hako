import type { ImportEntryOutcome } from "./import-entry-outcome.js";

export type ImportEntryListQuery = {
  importId: string;
  outcome?: ImportEntryOutcome;
  afterPosition?: number;
  limit: number;
};
