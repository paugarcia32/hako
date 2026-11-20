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
  listFailedIds(types: string[]): string[];
  claimNext(types: string[], now: Date): JobRecord | undefined;
  setProgress(id: string, progress: JobProgress): void;
  complete(id: string, now: Date): void;
  retry(id: string, runAt: Date, failure: JobFailureRecord, now: Date): void;
  fail(id: string, failure: JobFailureRecord, now: Date): void;
  // Puts a failed or cancelled job back in the queue as new; false when it is in another state.
  requeue(id: string, now: Date): boolean;
  // Queued (not running) jobs only; false otherwise.
  cancel(id: string, now: Date): boolean;
  // Failed, not yet dismissed jobs only; false otherwise.
  dismiss(id: string, now: Date): boolean;
  dismissFailedWithDedupeKey(dedupeKey: string, now: Date): number;
  requeueRunning(now: Date): number;
  deleteDoneBefore(cutoff: Date): number;
  deleteFailedOrCancelledBefore(cutoff: Date): number;
  deleteQueuedForItems(itemIds: string[]): number;
};
