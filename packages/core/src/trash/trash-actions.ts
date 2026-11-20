import type { ActivityData, TrashedItemRecord } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { PurgeReason } from "./models/purge-reason.js";
import type { PurgeTargets } from "./models/purge-targets.js";
import type { RestoreReason } from "./models/restore-reason.js";
import type { TrashReason } from "./models/trash-reason.js";

export function createDeletion(op: OperationScope, projectId?: string): string {
  const id = op.runtime.newId();
  op.repos.trash.insertDeletion({
    id,
    kind: projectId ? "project" : "items",
    actor: actorRef(op.actor),
    operationId: op.id,
    ...(projectId && { projectId }),
    createdAt: op.runtime.now(),
  });
  return id;
}

export function trashItems(
  op: OperationScope,
  ids: string[],
  deletionId: string,
  reason?: TrashReason,
): string[] {
  const trashed = op.repos.trash.trash(ids, deletionId, op.runtime.now());
  for (const id of trashed) {
    const data: ActivityData = { deletionId };
    if (reason) data.reason = reason;
    recordActivity(op, { action: "item.deleted", targetType: "item", targetId: id, data });
  }
  return trashed;
}

// A live item never points to a trashed project: one restored alone comes back without it.
export function restoreItems(
  op: OperationScope,
  enqueue: EnqueueJob,
  items: TrashedItemRecord[],
  reason?: RestoreReason,
): void {
  const { repos } = op;
  repos.trash.restore(items.map((item) => item.id));
  for (const item of items) {
    // A fetch that ran while the item was in the trash ended without doing anything.
    if (item.fetchStatus === "pending") enqueue(fetchItemJob(item.id), repos.jobs);
    const data: ActivityData = { deletionId: item.deletionId };
    if (reason) data.reason = reason;
    if (item.project && !repos.projects.findById(item.project.id)) {
      repos.items.clearProject([item.id]);
      data.projectCleared = item.project.id;
    }
    recordActivity(op, { action: "item.restored", targetType: "item", targetId: item.id, data });
  }
}

export function purgeItems(
  op: OperationScope,
  { itemIds, projectIds }: PurgeTargets,
  reason: PurgeReason,
): number {
  const { repos } = op;
  if (itemIds.length > 0 || projectIds.length > 0) {
    repos.jobs.deleteQueuedForItems(itemIds);
    repos.feedEntries.resetForItems(itemIds);
    repos.trash.purge(itemIds);
    repos.trash.purgeProjects(projectIds);
    const data: ActivityData = { itemIds, reason };
    if (projectIds.length > 0) data.projectIds = projectIds;
    recordActivity(op, { action: "trash.purged", targetType: "trash", targetId: "trash", data });
  }
  repos.trash.deleteEmptyDeletions();
  return itemIds.length;
}
