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
  // Only for queued jobs.
  queuePosition: z.number().int().positive().optional(),
  progress: JobProgress.optional(),
  error: JobError.optional(),
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().optional(),
  finishedAt: z.iso.datetime().optional(),
  nextRunAt: z.iso.datetime().optional(),
});
export type Job = z.infer<typeof Job>;
