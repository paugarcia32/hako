import type { ActivityRecord } from "./activity-record.js";
import type { ActivityTargetRef } from "./activity-target-ref.js";
import type { NewActivity } from "./new-activity.js";
import type { OperationRecord } from "./operation-record.js";

export type ActivityLogRepository = {
  insert(entry: NewActivity): void;
  list(): ActivityRecord[];
  listForOperation(operationId: string): ActivityRecord[];
  listForOperations(operationIds: string[]): ActivityRecord[];
  countForOperation(operationId: string): number;
  findLatest(action: string, targetId: string): ActivityRecord | undefined;
  hasLaterActivity(target: ActivityTargetRef, operation: OperationRecord): boolean;
};
