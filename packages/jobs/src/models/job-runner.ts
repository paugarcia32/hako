import type { EnqueueJob } from "./enqueue-job.js";
import type { JobCatalog } from "./job-catalog.js";
import type { JobHandler } from "./job-handler.js";
import type { UserJobOptions } from "./user-job-options.js";

export type JobRunner = JobCatalog & {
  // The instance's own housekeeping: its jobs belong to no library.
  register<T>(type: string, handler: JobHandler<T>): void;
  // Jobs of a library: each user's jobs run with a handler built for that user.
  registerForUser<T>(
    type: string,
    make: (userId: string) => JobHandler<T>,
    options: UserJobOptions,
  ): void;
  // Without a `jobs` repository, the job belongs to no library.
  enqueue: EnqueueJob;
  // Saves into the user's library unless given a transaction's `jobs` repository.
  enqueueFor(userId: string): EnqueueJob;
  recover(): void;
  start(): void;
  stop(): Promise<void>;
  runDue(): Promise<void>;
  cleanup(): void;
};
