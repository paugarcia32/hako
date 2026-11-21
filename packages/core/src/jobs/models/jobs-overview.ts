import type { JobBatchRecord, JobCounts } from "@hako/db";

export type JobsOverview = JobCounts & { workers: number; batches: JobBatchRecord[] };
