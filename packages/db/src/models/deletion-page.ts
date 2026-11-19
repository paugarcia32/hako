import type { DeletionSummary } from "./deletion-summary.js";
import type { TrashCursor } from "./trash-cursor.js";

export type DeletionPage = { deletions: DeletionSummary[]; next?: TrashCursor };
