import type { ExportChange } from "./export-change.js";
import type { ExportRecord } from "./export-record.js";
import type { ExportStatus } from "./export-status.js";
import type { NewExport } from "./new-export.js";

export type ExportsRepository = {
  insert(row: NewExport): void;
  findById(id: string): ExportRecord | undefined;
  listRecent(limit: number): ExportRecord[];
  transition(id: string, from: ExportStatus[], change: ExportChange, now: Date): boolean;
  listExpiredIds(now: Date): string[];
  listIdsIn(statuses: ExportStatus[]): string[];
};
