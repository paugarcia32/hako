import type { JobErrorDetails } from "@hako/db";

export type JobFailure = {
  code: string;
  message: string;
  details?: JobErrorDetails;
};
