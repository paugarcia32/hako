import type { JobProgress } from "@hako/db";
import type { Logger } from "pino";

export type JobContext = {
  jobId: string;
  attempt: number;
  log: Logger;
  progress(update: JobProgress): void;
  signal: AbortSignal;
};
