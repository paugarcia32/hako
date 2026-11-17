import type { Logger } from "pino";

export type JobContext = {
  jobId: string;
  attempt: number;
  log: Logger;
};
