import type { JobRecord } from "./job-record.js";
import type { JobState } from "./job-state.js";

export type JobView = JobRecord & {
  state: JobState;
  queuePosition?: number;
  targetTitle?: string;
  targetUrl?: string;
};
