import type { EnqueueJob } from "./enqueue-job.js";
import type { JobCatalog } from "./job-catalog.js";
import type { JobHandler } from "./job-handler.js";

export type JobRunner = JobCatalog & {
  register<T>(type: string, handler: JobHandler<T>): void;
  enqueue: EnqueueJob;
  recover(): void;
  start(): void;
  stop(): Promise<void>;
  runDue(): Promise<void>;
  cleanup(): void;
};
