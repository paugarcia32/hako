import { z } from "zod";
import { JobError } from "../jobs/job-error.js";

// From the item's latest fetch job; missing once the job cleanup removed it.
export const ItemFetch = z.object({
  attempts: z.number().int().nonnegative(),
  maxAttempts: z.number().int().positive(),
  lastAttemptAt: z.iso.datetime().optional(),
  error: JobError.optional(),
  jobId: z.string().optional(),
});
export type ItemFetch = z.infer<typeof ItemFetch>;
