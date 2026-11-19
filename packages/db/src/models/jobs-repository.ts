import type { JobRecord } from "./job-record.js";
import type { NewJob } from "./new-job.js";

export type JobsRepository = {
  // Returns false when an active job with the same dedupe key already exists.
  insert(job: NewJob): boolean;
  findById(id: string): JobRecord | undefined;
  claimNext(types: string[], now: Date): JobRecord | undefined;
  complete(id: string, now: Date): void;
  retry(id: string, runAt: Date, error: string, now: Date): void;
  fail(id: string, error: string, now: Date): void;
  requeueRunning(now: Date): number;
  deleteDoneBefore(cutoff: Date): number;
  deleteQueuedForItems(itemIds: string[]): number;
};
