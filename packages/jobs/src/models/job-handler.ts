import type { Repositories } from "@hako/db";
import type { z } from "zod";
import type { JobContext } from "./job-context.js";
import type { JobFailure } from "./job-failure.js";
import type { JobHooks } from "./job-hooks.js";
import type { JobRequest } from "./job-request.js";
import type { JobVisibility } from "./job-visibility.js";

export type JobHandler<T> = {
  payload: z.ZodType<T>;
  visibility: JobVisibility;
  // Running jobs of this type can be cancelled: `ctx.signal` is aborted and the job ends cancelled.
  cancellable?: boolean;
  hooks?: JobHooks<T>;
  run(payload: T, ctx: JobContext): Promise<void>;
  // Called once, when the job will not be retried any more, in the transaction that marks the
  // job failed: it writes through `repos`, synchronously.
  onFailed?(payload: T, failure: JobFailure, repos: Repositories, ctx: JobContext): void;
  // Scheduled jobs: the job to enqueue once this one is done or failed for good (e.g. runAt = tomorrow).
  // It runs after the job's row is finished, so it can reuse the same dedupe key.
  next?(payload: T, ctx: JobContext): JobRequest | undefined;
};
