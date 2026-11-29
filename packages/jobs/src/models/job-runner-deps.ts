import type { LibraryStores } from "@hako/db";
import type { Logger } from "pino";

export type JobRunnerDeps = {
  stores: LibraryStores;
  log: Logger;
  now(): Date;
  newId(): string;
  concurrency?: number;
  lowPriorityWorkers?: number;
  pollIntervalMs?: number;
  shutdownTimeoutMs?: number;
  progressIntervalMs?: number;
  backoffMs?(attempt: number): number;
};
