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
  // Batches with at least one active job, oldest first.
  listActiveBatches(types: string[]): JobBatchRecord[];
  countBatch(batchId: string): JobBatchCounts;
  listFailedIds(types: string[], batchId?: string): string[];
  // Jobs below `minPriority` are left in the queue.
  claimNext(types: string[], now: Date, minPriority?: number): JobRecord | undefined;
  setProgress(id: string, progress: JobProgress): void;
  // complete, retry, fail and markCancelled end a running job; false when it is not running.
  complete(id: string, now: Date): boolean;
  retry(id: string, runAt: Date, failure: JobFailureRecord, now: Date): boolean;
  fail(id: string, failure: JobFailureRecord, now: Date): boolean;
  // Puts a failed or cancelled job back in the queue as new; false when it is in another state.
  requeue(id: string, now: Date): boolean;
  // Queued (not running) jobs only; false otherwise.
  cancel(id: string, now: Date): boolean;
  // Running jobs only; the runner aborts them. False otherwise.
  requestCancel(id: string, now: Date): boolean;
  // The ids among `ids` whose cancellation was requested.
  listCancelRequested(ids: string[]): string[];
  // Ends a running job whose cancellation was requested.
  markCancelled(id: string, now: Date): boolean;
  // Failed, not yet dismissed jobs only; false otherwise.
  dismiss(id: string, now: Date): boolean;
  dismissFailedWithDedupeKey(dedupeKey: string, now: Date): number;
  // Jobs whose cancellation was requested end as cancelled instead, and jobs on their last
  // attempt stay running: `listRunning` returns them so the runner can fail them.
  requeueRunning(now: Date): number;
  listRunning(): JobRecord[];
  deleteDoneBefore(cutoff: Date): number;
  deleteFailedOrCancelledBefore(cutoff: Date): number;
  deleteQueuedForItems(itemIds: string[]): number;
};
