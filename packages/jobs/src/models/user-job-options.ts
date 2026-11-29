import type { JobVisibility } from "./job-visibility.js";

// What the runner needs to know about a per-user job type before any of its handlers exists.
export type UserJobOptions = {
  visibility: JobVisibility;
  cancellable?: boolean;
};
