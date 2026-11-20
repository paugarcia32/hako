import type { JobCursor } from "./job-cursor.js";
import type { JobView } from "./job-view.js";

export type JobListPage = { jobs: JobView[]; nextCursor?: JobCursor };
