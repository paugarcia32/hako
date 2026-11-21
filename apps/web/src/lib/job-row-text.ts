import type { Job, JobBatch } from "@hako/schemas";
import { jobErrorText, jobStepText, jobTypeLabel } from "./job-messages.js";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;

export function formatElapsed(ms: number): string {
  if (ms < minute) return `${Math.max(0, Math.floor(ms / second))}s`;
  if (ms < hour) return `${Math.floor(ms / minute)}m`;
  if (ms < 24 * hour) return `${Math.floor(ms / hour)}h`;
  return `${Math.floor(ms / (24 * hour))}d`;
}

// "Timed out" → "timed out", but acronyms like "DNS" stay as they are.
function lowerFirst(text: string): string {
  if (/^[A-Z0-9]{2}/.test(text)) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

// URLs show while the work is not done (that's all there is before a fetch); titles after.
export function jobTitle(job: Job): { title: string; mono: boolean } {
  const { title, url } = job.target;
  if (job.status === "done" && title) return { title, mono: false };
  if (url) return { title: url, mono: true };
  if (title) return { title, mono: false };
  return { title: jobTypeLabel(job.type), mono: false };
}

// The export a finished job produced, whose file can be downloaded.
export function downloadableExportId(job: Job): string | undefined {
  return job.target.kind === "export" && job.status === "done" ? job.target.id : undefined;
}

export function jobStatusLine(job: Job, running: number, now: Date): string {
  switch (job.status) {
    case "running":
      return jobStepText(job.progress?.step);
    case "queued": {
      const position = job.queuePosition;
      if (position === undefined || running === 0) return "Queued";
      if (position === 1) return `Queued · starts after the current ${running}`;
      return `Queued · ${position - 1} ahead`;
    }
    case "retrying": {
      const attempt = `Retrying (${job.attempts + 1} of ${job.maxAttempts})`;
      const wait = job.nextRunAt ? new Date(job.nextRunAt).getTime() - now.getTime() : 0;
      if (wait >= second) return `${attempt} · next try in ${Math.ceil(wait / second)} s`;
      return `${attempt} · ${lowerFirst(jobErrorText(job.error).line)}`;
    }
    case "failed":
      return jobErrorText(job.error).line;
    case "done":
      return "Done";
    case "cancelled":
      return "Cancelled";
  }
}

export function jobTime(job: Job, now: Date): string {
  const since = (iso: string) => formatElapsed(now.getTime() - new Date(iso).getTime());
  if (job.status === "running" && job.startedAt) return since(job.startedAt);
  if (job.finishedAt) return since(job.finishedAt);
  return since(job.createdAt);
}

export function jobProgress(job: Job): number | undefined {
  const { done, total } = job.progress ?? {};
  return done !== undefined && total ? done / total : undefined;
}

export function batchTitle(batch: JobBatch): string {
  return `Fetching imported pages · ${batch.title}`;
}

export function batchStatusLine(batch: JobBatch): string {
  const progress = `${batch.done} / ${batch.total}`;
  return batch.failed > 0 ? `${progress} · ${batch.failed} failed` : progress;
}

export function batchProgress(batch: JobBatch): number | undefined {
  return batch.total > 0 ? batch.done / batch.total : undefined;
}
