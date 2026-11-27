import type { ActivityRecord } from "./activity-record.js";
import type { ActivityTargetRef } from "./activity-target-ref.js";
import type { NewActivity } from "./new-activity.js";
import type { OperationRecord } from "./operation-record.js";

export type ActivityLogRepository = {
  insert(entry: NewActivity): void;
  list(): ActivityRecord[];
  // In the order they were written.
  listForOperation(operationId: string): ActivityRecord[];
  // In the order they were written.
  listForOperations(operationIds: string[]): ActivityRecord[];
  countForOperation(operationId: string): number;
  findLatest(action: string, targetId: string): ActivityRecord | undefined;
  // Rows on the target written after the operation by another one that still stands.
  hasLaterActivity(target: ActivityTargetRef, operation: OperationRecord): boolean;
};
