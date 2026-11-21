import type { JobErrorDetails } from "./job-error-details.js";
import type { JobStatus } from "./job-status.js";

export type ItemContentJob = {
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  error?: { code: string; details?: JobErrorDetails };
};
