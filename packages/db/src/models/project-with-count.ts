import type { ProjectRecord } from "./project-record.js";

export type ProjectWithCount = ProjectRecord & { itemCount: number };
