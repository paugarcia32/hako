import { z } from "zod";

// `retrying` is a queued job that already failed at least once and will run again.
export const jobStatuses = [
  "queued",
  "running",
  "retrying",
  "done",
  "failed",
  "cancelled",
] as const;
export const JobStatus = z.enum(jobStatuses);
export type JobStatus = z.infer<typeof JobStatus>;
