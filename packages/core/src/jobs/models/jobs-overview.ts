import type { JobCounts } from "@hako/db";

export type JobsOverview = JobCounts & { workers: number };
