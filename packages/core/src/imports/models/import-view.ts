import type { ImportEntryOutcome, ImportRecord, JobBatchCounts, JobProgress } from "@hako/db";

export type ImportView = {
  record: ImportRecord;
  results?: Record<ImportEntryOutcome, number>;
  fetch?: JobBatchCounts;
  progress?: JobProgress;
  readStartedAt?: Date;
  readFinishedAt?: Date;
};
