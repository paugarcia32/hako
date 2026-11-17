import type { z } from "zod";
import type { JobContext } from "./job-context.js";
import type { JobFailure } from "./job-failure.js";

export type JobHandler<T> = {
  payload: z.ZodType<T>;
  run(payload: T, ctx: JobContext): Promise<void>;
  // Called once, when the job will not be retried any more.
  onFailed?(payload: T, failure: JobFailure, ctx: JobContext): void;
};
