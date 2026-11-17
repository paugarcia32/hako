import type { EnqueueJob } from "./enqueue-job.js";
import type { JobHandler } from "./job-handler.js";

export type JobRunner = {
  register<T>(type: string, handler: JobHandler<T>): void;
  enqueue: EnqueueJob;
  recover(): void;
  start(): void;
  stop(): Promise<void>;
  // Runs every due job until none is left; the poller does the same in the background.
  runDue(): Promise<void>;
};
