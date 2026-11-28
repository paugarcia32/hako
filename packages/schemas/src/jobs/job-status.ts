import { z } from "zod";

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
