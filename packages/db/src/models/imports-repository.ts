import type { ImportChange } from "./import-change.js";
import type { ImportEntryListQuery } from "./import-entry-list-query.js";
import type { ImportEntryOutcome } from "./import-entry-outcome.js";
import type { ImportEntryRecord } from "./import-entry-record.js";
import type { ImportEntryResult } from "./import-entry-result.js";
import type { ImportRecord } from "./import-record.js";
import type { ImportStatus } from "./import-status.js";
import type { NewImport } from "./new-import.js";

export type ImportsRepository = {
  insert(row: NewImport): void;
  findById(id: string): ImportRecord | undefined;
  listRecent(limit: number): ImportRecord[];
  update(id: string, change: ImportChange, now: Date): void;
  // Changes the status only from one of `from`; false when the import was in another one.
  transition(id: string, from: ImportStatus[], change: ImportChange, now: Date): boolean;
  listIdsWithStatus(status: ImportStatus, updatedBefore: Date): string[];
  listIdsIn(statuses: ImportStatus[]): string[];
  insertEntries(entries: ImportEntryRecord[]): void;
  deleteEntries(importId: string): void;
  listPendingEntries(importId: string, limit: number): ImportEntryRecord[];
  listEntries(query: ImportEntryListQuery): ImportEntryRecord[];
  setEntryResult(id: string, result: ImportEntryResult): void;
  countOutcomes(importId: string): Record<ImportEntryOutcome, number>;
  // Items this import created that are still live (not trashed or purged).
  listLiveCreatedItemIds(importId: string): string[];
  deleteEntriesOfFinishedBefore(cutoff: Date): number;
};
