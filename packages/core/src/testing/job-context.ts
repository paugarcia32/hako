import type { JobProgress } from "@hako/db";
import type { JobContext } from "@hako/jobs";
import { type Logger, pino } from "pino";

export function testJobContext(log: Logger = pino({ level: "silent" })) {
  const progress: JobProgress[] = [];
  const ctx: JobContext = {
    jobId: "job-1",
    attempt: 1,
    log,
    progress: (update) => progress.push(update),
  };
  return { ctx, progress };
}
