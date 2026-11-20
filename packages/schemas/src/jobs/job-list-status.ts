import { z } from "zod";

// active = queued + retrying + running; done = done + cancelled; failed leaves dismissed ones out.
export const jobListStatuses = ["active", "failed", "done"] as const;
export const JobListStatus = z.enum(jobListStatuses);
export type JobListStatus = z.infer<typeof JobListStatus>;
