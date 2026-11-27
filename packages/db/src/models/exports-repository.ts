import type { ExportChange } from "./export-change.js";
import type { ExportRecord } from "./export-record.js";
import type { ExportStatus } from "./export-status.js";
import type { NewExport } from "./new-export.js";

export type ExportsRepository = {
  insert(row: NewExport): void;
  findById(id: string): ExportRecord | undefined;
  // Newest first, without the expired ones.
  listRecent(limit: number): ExportRecord[];
  // Changes the export only from one of `from`; false when it was in another status.
  transition(id: string, from: ExportStatus[], change: ExportChange, now: Date): boolean;
  // Done exports whose file is past `expiresAt`.
  listExpiredIds(now: Date): string[];
  listIdsIn(statuses: ExportStatus[]): string[];
};
