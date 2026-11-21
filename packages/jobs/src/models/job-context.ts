import type { JobProgress } from "@hako/db";
import type { Logger } from "pino";

export type JobContext = {
  jobId: string;
  attempt: number;
  log: Logger;
  // Merged with what was reported before; written at most once per second.
  progress(update: JobProgress): void;
  // Aborted when the user cancels a running job of a `cancellable` type.
  signal: AbortSignal;
};
