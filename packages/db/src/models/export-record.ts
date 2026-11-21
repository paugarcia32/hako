import type { ExportFormat } from "./export-format.js";
import type { ExportScopeRecord } from "./export-scope-record.js";
import type { ExportStatus } from "./export-status.js";

export type ExportRecord = {
  id: string;
  status: ExportStatus;
  format: ExportFormat;
  scope: ExportScopeRecord;
  filename: string;
  actor: string;
  bytes?: number;
  items?: number;
  files?: number;
  errorCode?: string;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  finishedAt?: Date;
  expiresAt?: Date;
};
