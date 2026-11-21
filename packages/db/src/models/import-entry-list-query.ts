import type { ImportEntryOutcome } from "./import-entry-outcome.js";

export type ImportEntryListQuery = {
  importId: string;
  outcome?: ImportEntryOutcome;
  // Entries after this position (keyset paging).
  afterPosition?: number;
  limit: number;
};
