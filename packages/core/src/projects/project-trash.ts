import type { ActivityData, ProjectRecord, Repositories } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { ProjectDeleteMode } from "@hako/schemas";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { reviseItem } from "../items/revise-item.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { restoreItems, trashItems } from "../trash/trash-actions.js";
import { ProjectDeletedData } from "./models/project-deleted-data.js";

export function compactPositions(repos: Repositories, at: Date): void {
  repos.projects.setPositions(
    repos.projects.list().map((p) => p.id),
    at,
  );
}

// "Name", or "Name (2)", "Name (3)"… when a live project already has it.
export function freeProjectName(repos: Repositories, name: string): string {
  if (!repos.projects.findByName(name)) return name;
  for (let n = 2; ; n++) {
    const candidate = `${name} (${n})`;
    if (!repos.projects.findByName(candidate)) return candidate;
  }
}

// Moves the project into `deletionId` with what the mode says about its live items, among
// `onlyItems` when given (undo of a restore). Returns how many items it unassigned or trashed.
export function moveProjectToTrash(
  op: OperationScope,
  project: ProjectRecord,
  mode: ProjectDeleteMode,
  deletionId: string,
  onlyItems?: string[],
): number {
  const { repos, runtime } = op;
  const now = runtime.now();
  const itemIds = repos.items
    .listLiveIdsInProject(project.id)
    .filter((id) => !onlyItems || onlyItems.includes(id));
  repos.trash.trashProject(project.id, deletionId, now);
  if (mode === "keep") {
    for (const item of repos.items.findByIds(itemIds)) {
      reviseItem(op, item, { project: { kind: "clear" }, reason: "project.deleted" });
    }
  } else {
    trashItems(op, itemIds, deletionId, "project.deleted");
  }
  compactPositions(repos, now);
  recordActivity(op, {
    action: "project.deleted",
    targetKind: "project",
    targetId: project.id,
    data: { items: mode, count: itemIds.length, deletionId, itemIds, name: project.name },
  });
  return itemIds.length;
}

// Brings back the project of a deletion at its old position (clamped to the end), renamed
// when its name was taken since, with the items its deletion took or unassigned.
export function restoreProjectDeletion(
  op: OperationScope,
  enqueue: EnqueueJob,
  deletionId: string,
  projectId: string,
): number {
  const { repos, runtime } = op;
  const project = repos.trash.findProject(projectId);
  if (!project || project.deletionId !== deletionId) return 0;
  const deletedRow = repos.activity.findLatest("project.deleted", projectId);
  const deleted = ProjectDeletedData.safeParse(deletedRow?.data);
  const mode: ProjectDeleteMode = deleted.success ? deleted.data.items : "keep";
  const now = runtime.now();

  const name = freeProjectName(repos, project.name);
  const order = repos.projects.list().map((p) => p.id);
  order.splice(Math.min(project.position, order.length), 0, project.id);
  repos.trash.restoreProject(project.id, name, now);
  repos.projects.setPositions(order, now);

  let itemIds: string[];
  if (mode === "delete") {
    const items = repos.trash.findItems(repos.trash.itemIdsInDeletions([deletionId]));
    restoreItems(op, enqueue, items, "project.restored");
    itemIds = items.map((item) => item.id);
  } else {
    const candidates = deleted.success ? deleted.data.itemIds : [];
    itemIds = repos.items
      .findByIds(candidates)
      .filter((item) => !item.project)
      .map((item) => item.id);
    repos.items.assignProject(itemIds, project.id);
  }

  const data: ActivityData = { deletionId, items: mode, itemIds };
  if (name !== project.name) data.name = fieldChange(project.name, name);
  recordActivity(op, {
    action: "project.restored",
    targetKind: "project",
    targetId: project.id,
    data,
  });
  return itemIds.length;
}
