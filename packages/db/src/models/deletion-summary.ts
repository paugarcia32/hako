import type { DeletionRecord } from "./deletion-record.js";
import type { ProjectRef } from "./project-ref.js";

export type DeletionSummary = DeletionRecord & { itemCount: number; project?: ProjectRef };
