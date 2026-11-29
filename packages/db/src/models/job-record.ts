import type { JobErrorDetails } from "./job-error-details.js";
import type { JobProgress } from "./job-progress.js";
import type { JobStatus } from "./job-status.js";
import type { JobTarget } from "./job-target.js";
import type { JsonValue } from "./json-value.js";

export type JobRecord = {
  id: string;
  // Absent on the instance's own housekeeping jobs.
  userId?: string;
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  status: JobStatus;
  target: JobTarget;
  batchId?: string;
  priority: number;
  attempts: number;
  maxAttempts: number;
  runAt: Date;
  lockedAt?: Date;
  progress?: JobProgress;
  error?: { code: string; details?: JobErrorDetails };
  lastError?: string;
  startedAt?: Date;
  finishedAt?: Date;
  dismissedAt?: Date;
  cancelRequestedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};
