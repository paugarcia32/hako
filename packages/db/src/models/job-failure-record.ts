import type { JobErrorDetails } from "./job-error-details.js";

export type JobFailureRecord = {
  code: string;
  message: string;
  details?: JobErrorDetails;
};
