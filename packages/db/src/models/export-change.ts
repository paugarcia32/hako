import type { ExportStatus } from "./export-status.js";

export type ExportChange = {
  status?: ExportStatus;
  bytes?: number;
  itemCount?: number;
  fileCount?: number;
  errorCode?: string;
  startedAt?: Date;
  finishedAt?: Date;
  expiresAt?: Date;
};
