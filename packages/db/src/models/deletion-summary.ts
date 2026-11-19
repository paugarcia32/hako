import type { DeletionRecord } from "./deletion-record.js";

export type DeletionSummary = DeletionRecord & { itemCount: number };
