import type { ImportEntryMatch } from "./import-entry-match.js";
import type { ImportEntryOutcome } from "./import-entry-outcome.js";
import type { ItemStatus } from "./item-status.js";

export type ImportEntryRecord = {
  id: string;
  importId: string;
  position: number;
  url: string;
  // Absent when the URL is not valid.
  urlNormalized?: string;
  title?: string;
  note?: string;
  description?: string;
  imageUrl?: string;
  tags: string[];
  folders: string[];
  addedAt?: Date;
  status?: ItemStatus;
  match?: ImportEntryMatch;
  outcome: ImportEntryOutcome;
  itemId?: string;
  errorCode?: string;
};
