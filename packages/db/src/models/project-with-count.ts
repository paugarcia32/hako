import type { ProjectRecord } from "./project-record.js";
import type { ProjectStats } from "./project-stats.js";

export type ProjectWithCount = ProjectRecord & ProjectStats;
