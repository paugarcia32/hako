import type { JobView } from "@hako/db";

export type JobPage = { jobs: JobView[]; nextCursor?: string };
