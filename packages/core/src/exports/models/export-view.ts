import type { ExportRecord, JobProgress } from "@hako/db";

export type ExportView = {
  record: ExportRecord;
  projectName?: string;
  progress?: JobProgress;
};
