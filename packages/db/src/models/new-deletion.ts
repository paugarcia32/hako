import type { DeletionRecord } from "./deletion-record.js";

// The actor is the operation's: it is read through `operation_id`, not stored on the row.
export type NewDeletion = Omit<DeletionRecord, "actor">;
