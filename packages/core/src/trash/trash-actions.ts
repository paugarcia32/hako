import type { ActivityData, TrashedItemRecord } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { PurgeReason } from "./models/purge-reason.js";
import type { RestoreReason } from "./models/restore-reason.js";

export function createDeletion(op: OperationScope): string {
  const id = op.runtime.newId();
  op.repos.trash.insertDeletion({
    id,
    kind: "items",
    actor: actorRef(op.actor),
    operationId: op.id,
    createdAt: op.runtime.now(),
  });
  return id;
}

export function trashItems(op: OperationScope, ids: string[], deletionId: string): string[] {
  const trashed = op.repos.trash.trash(ids, deletionId, op.runtime.now());
  for (const id of trashed) {
    recordActivity(op, {
      action: "item.deleted",
      targetType: "item",
      targetId: id,
      data: { deletionId },
    });
  }
  return trashed;
}

export function restoreItems(
  op: OperationScope,
  enqueue: EnqueueJob,
  items: TrashedItemRecord[],
  reason?: RestoreReason,
): void {
  op.repos.trash.restore(items.map((item) => item.id));
  for (const item of items) {
    // A fetch that ran while the item was in the trash ended without doing anything.
    if (item.fetchStatus === "pending") enqueue(fetchItemJob(item.id), op.repos.jobs);
    const data: ActivityData = { deletionId: item.deletionId };
    if (reason) data.reason = reason;
    recordActivity(op, { action: "item.restored", targetType: "item", targetId: item.id, data });
  }
}

export function purgeItems(op: OperationScope, itemIds: string[], reason: PurgeReason): number {
  const { repos } = op;
  if (itemIds.length > 0) {
    repos.jobs.deleteQueuedForItems(itemIds);
    repos.trash.purge(itemIds);
    recordActivity(op, {
      action: "trash.purged",
      targetType: "trash",
      targetId: "trash",
      data: { itemIds, reason },
    });
  }
  repos.trash.deleteEmptyDeletions();
  return itemIds.length;
}
