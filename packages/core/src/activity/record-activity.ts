import type { OperationScope } from "../operations/models/operation-scope.js";
import { actorRef } from "./actor-ref.js";
import type { ActivityEntry } from "./models/activity-entry.js";

export function recordActivity(op: OperationScope, entry: ActivityEntry): void {
  op.repos.activity.insert({
    id: op.runtime.newId(),
    actor: actorRef(op.actor),
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    data: entry.data,
    operationId: op.id,
    createdAt: op.runtime.now(),
  });
}
