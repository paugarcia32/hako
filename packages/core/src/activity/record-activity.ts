import type { OperationScope } from "../operations/models/operation-scope.js";
import type { ActivityEntry } from "./models/activity-entry.js";

export function recordActivity(op: OperationScope, entry: ActivityEntry): void {
  op.repos.activity.insert({
    id: op.runtime.newId(),
    action: entry.action,
    targetKind: entry.targetKind,
    targetId: entry.targetId,
    data: entry.data,
    operationId: op.id,
    createdAt: op.runtime.now(),
  });
}
