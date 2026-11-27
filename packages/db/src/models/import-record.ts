import type { ImportFormat } from "./import-format.js";
import type { ImportOptionsRecord } from "./import-options-record.js";
import type { ImportPreview } from "./import-preview.js";
import type { ImportStatus } from "./import-status.js";

export type ImportRecord = {
  id: string;
  status: ImportStatus;
  format: ImportFormat;
  csvProfile?: string;
  filename: string;
  bytes: number;
  createdBy: string;
  options?: ImportOptionsRecord;
  preview?: ImportPreview;
  operationId?: string;
  errorCode?: string;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  finishedAt?: Date;
};
