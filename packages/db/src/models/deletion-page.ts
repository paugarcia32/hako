import type { DeletionSummary } from "./deletion-summary.js";
import type { TimeIdCursor } from "./time-id-cursor.js";

export type DeletionPage = { deletions: DeletionSummary[]; next?: TimeIdCursor };
