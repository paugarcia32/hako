import type { JobsRepository } from "@hako/db";
import type { Logger } from "pino";

export type JobRunnerDeps = {
  jobs: JobsRepository;
  log: Logger;
  now(): Date;
  newId(): string;
  concurrency?: number;
  // How many workers negative-priority jobs may use at once. Default: all but one, at least one.
  lowPriorityWorkers?: number;
  pollIntervalMs?: number;
  shutdownTimeoutMs?: number;
  progressIntervalMs?: number;
  backoffMs?(attempt: number): number;
};
