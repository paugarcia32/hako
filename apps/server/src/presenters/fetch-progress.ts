import type { ItemContentJob } from "@hako/db";
import type { FetchProgress } from "@hako/schemas";

export function toFetchProgress(job: ItemContentJob): FetchProgress | undefined {
  if (job.status === "queued") {
    const state = job.attempts === 0 ? "queued" : "retrying";
    return { state, attempt: job.attempts + 1, maxAttempts: job.maxAttempts };
  }
  if (job.status === "running") {
    const state = job.attempts > 1 ? "retrying" : "running";
    return { state, attempt: Math.max(job.attempts, 1), maxAttempts: job.maxAttempts };
  }
  return undefined;
}
