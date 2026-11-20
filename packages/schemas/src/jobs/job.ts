import { z } from "zod";
import { JobError } from "./job-error.js";
import { JobProgress } from "./job-progress.js";
import { JobStatus } from "./job-status.js";
import { JobTarget } from "./job-target.js";

export const Job = z.object({
  id: z.string(),
  type: z.string(),
  target: JobTarget,
  status: JobStatus,
  attempts: z.number().int().nonnegative(),
  maxAttempts: z.number().int().positive(),
  // 1-based place in the queue of due jobs (all types), for queued jobs only.
  queuePosition: z.number().int().positive().optional(),
  progress: JobProgress.optional(),
  error: JobError.optional(),
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().optional(),
  finishedAt: z.iso.datetime().optional(),
  // When a retrying job runs again.
  nextRunAt: z.iso.datetime().optional(),
});
export type Job = z.infer<typeof Job>;
