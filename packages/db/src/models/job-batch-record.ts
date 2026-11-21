import type { JobBatchCounts } from "./job-batch-counts.js";

export type JobBatchRecord = JobBatchCounts & {
  id: string;
  title: string;
};
