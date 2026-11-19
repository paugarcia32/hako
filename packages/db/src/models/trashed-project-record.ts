import type { ProjectRecord } from "./project-record.js";

export type TrashedProjectRecord = ProjectRecord & { deletedAt: Date; deletionId: string };
