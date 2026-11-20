import type { EnqueueJob } from "./enqueue-job.js";
import type { JobCatalog } from "./job-catalog.js";
import type { JobHandler } from "./job-handler.js";

export type JobRunner = JobCatalog & {
  register<T>(type: string, handler: JobHandler<T>): void;
  enqueue: EnqueueJob;
  recover(): void;
  start(): void;
  stop(): Promise<void>;
  // Runs every due job until none is left; the poller does the same in the background.
  runDue(): Promise<void>;
  // Deletes finished jobs past their retention; also runs every few hours once started.
  cleanup(): void;
};
