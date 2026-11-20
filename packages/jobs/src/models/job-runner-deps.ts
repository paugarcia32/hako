import type { JobsRepository } from "@hako/db";
import type { Logger } from "pino";

export type JobRunnerDeps = {
  jobs: JobsRepository;
  log: Logger;
  now(): Date;
  newId(): string;
  concurrency?: number;
  pollIntervalMs?: number;
  shutdownTimeoutMs?: number;
  progressIntervalMs?: number;
  backoffMs?(attempt: number): number;
};
