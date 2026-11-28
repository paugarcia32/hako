import type { JobBatchCounts } from "./job-batch-counts.js";
import type { JobBatchRecord } from "./job-batch-record.js";
import type { JobCounts } from "./job-counts.js";
import type { JobFailureRecord } from "./job-failure-record.js";
import type { JobListPage } from "./job-list-page.js";
import type { JobListQuery } from "./job-list-query.js";
import type { JobProgress } from "./job-progress.js";
import type { JobRecord } from "./job-record.js";
import type { JobTargetKind } from "./job-target-kind.js";
import type { JobView } from "./job-view.js";
import type { NewJob } from "./new-job.js";

export type JobsRepository = {
  // Returns false when an active job with the same dedupe key already exists.
  insert(job: NewJob): boolean;
  findById(id: string): JobRecord | undefined;
  findView(id: string, now: Date): JobView | undefined;
  findActiveByDedupeKey(dedupeKey: string): JobRecord | undefined;
  latestForTarget(type: string, kind: JobTargetKind, id: string): JobRecord | undefined;
  list(query: JobListQuery): JobListPage;
  counts(types: string[]): JobCounts;
  listActiveBatches(types: string[]): JobBatchRecord[];
  countBatch(batchId: string): JobBatchCounts;
  listFailedIds(types: string[], batchId?: string): string[];
  // Jobs below `minPriority` are left in the queue.
  claimNext(types: string[], now: Date, minPriority?: number): JobRecord | undefined;
  setProgress(id: string, progress: JobProgress): void;
  complete(id: string, now: Date): boolean;
  retry(id: string, runAt: Date, failure: JobFailureRecord, now: Date): boolean;
  fail(id: string, failure: JobFailureRecord, now: Date): boolean;
  requeue(id: string, now: Date): boolean;
  cancel(id: string, now: Date): boolean;
  requestCancel(id: string, now: Date): boolean;
  listCancelRequested(ids: string[]): string[];
  markCancelled(id: string, now: Date): boolean;
  dismiss(id: string, now: Date): boolean;
  dismissFailedWithDedupeKey(dedupeKey: string, now: Date): number;
  requeueRunning(now: Date): number;
  listRunning(): JobRecord[];
  deleteDoneBefore(cutoff: Date): number;
  deleteFailedOrCancelledBefore(cutoff: Date): number;
  deleteQueuedForItems(itemIds: string[]): number;
};
