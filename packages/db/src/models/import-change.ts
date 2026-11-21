import type { ImportOptionsRecord } from "./import-options-record.js";
import type { ImportPreview } from "./import-preview.js";
import type { ImportStatus } from "./import-status.js";

export type ImportChange = {
  status?: ImportStatus;
  options?: ImportOptionsRecord;
  preview?: ImportPreview;
  operationId?: string;
  errorCode?: string;
  startedAt?: Date;
  finishedAt?: Date;
};
