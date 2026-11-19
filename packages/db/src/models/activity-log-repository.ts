import type { ActivityRecord } from "./activity-record.js";

export type ActivityLogRepository = {
  insert(entry: ActivityRecord): void;
  list(): ActivityRecord[];
  // In the order they were written.
  listForOperation(operationId: string): ActivityRecord[];
  countForOperation(operationId: string): number;
  findLatest(action: string, targetId: string): ActivityRecord | undefined;
};
