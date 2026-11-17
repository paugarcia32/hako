import type { ActivityRecord } from "./activity-record.js";

export type ActivityLogRepository = {
  insert(entry: ActivityRecord): void;
  list(): ActivityRecord[];
};
