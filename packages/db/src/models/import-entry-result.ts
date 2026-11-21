import type { ImportEntryOutcome } from "./import-entry-outcome.js";

export type ImportEntryResult = {
  outcome: ImportEntryOutcome;
  itemId?: string;
  errorCode?: string;
};
