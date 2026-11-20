import type { JobPage } from "@hako/core/jobs";
import type { JobRecord, JobView } from "@hako/db";
import type { ItemFetch, Job, JobListResponse } from "@hako/schemas";

export function toJob(view: JobView): Job {
  const job: Job = {
    id: view.id,
    type: view.type,
    target: { kind: view.target.kind },
    status: view.state,
    attempts: view.attempts,
    maxAttempts: view.maxAttempts,
    createdAt: view.createdAt.toISOString(),
  };
  if (view.target.id) job.target.id = view.target.id;
  if (view.targetTitle) job.target.title = view.targetTitle;
  if (view.targetUrl) job.target.url = view.targetUrl;
  if (view.targetFetchStatus === "limited") job.target.limited = true;
  if (view.queuePosition !== undefined && view.state === "queued") {
    job.queuePosition = view.queuePosition;
  }
  if (view.progress) job.progress = view.progress;
  if (view.error) job.error = view.error;
  if (view.startedAt) job.startedAt = view.startedAt.toISOString();
  if (view.finishedAt) job.finishedAt = view.finishedAt.toISOString();
  if (view.state === "retrying") job.nextRunAt = view.runAt.toISOString();
  return job;
}

export function toJobList(page: JobPage): JobListResponse {
  const body: JobListResponse = { jobs: page.jobs.map(toJob) };
  if (page.nextCursor) body.nextCursor = page.nextCursor;
  return body;
}

export function toItemFetch(job: JobRecord): ItemFetch {
  const fetch: ItemFetch = {
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    jobId: job.id,
  };
  // Jobs from before started_at existed only have their last update.
  const lastAttemptAt = job.startedAt ?? (job.attempts > 0 ? job.updatedAt : undefined);
  if (lastAttemptAt) fetch.lastAttemptAt = lastAttemptAt.toISOString();
  if (job.error) fetch.error = job.error;
  return fetch;
}
