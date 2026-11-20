// What clients see: `retrying` is a queued job that already failed at least once.
export const jobStates = ["queued", "running", "retrying", "done", "failed", "cancelled"] as const;
export type JobState = (typeof jobStates)[number];
