import type { ActivityRecord } from "./activity-record.js";

// The actor is the operation's: it is read through `operation_id`, not stored on the row.
export type NewActivity = Omit<ActivityRecord, "actor">;
