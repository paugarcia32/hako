export const jobListGroups = ["active", "failed", "done"] as const;
export type JobListGroup = (typeof jobListGroups)[number];
