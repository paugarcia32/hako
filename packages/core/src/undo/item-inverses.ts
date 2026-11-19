import { recordActivity } from "../activity/record-activity.js";
import type { ItemRevision } from "../items/models/item-revision.js";
import { reviseItem } from "../items/revise-item.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { quote } from "../operations/quote.js";
import { restoreItems, trashItems } from "../trash/trash-actions.js";
import { DeletionRefData } from "./models/deletion-ref-data.js";
import type { Inverse } from "./models/inverse.js";
import { ItemCreatedData } from "./models/item-created-data.js";
import { ItemUpdatedData } from "./models/item-updated-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

// Tags the undone change created on the fly go too, unless something uses them since.
function removeUnusedTags(op: OperationScope, names: string[]): void {
  for (const tag of op.repos.tags.findByNames(names)) {
    if (op.repos.tags.listItemIds(tag.id).length === 0) op.repos.tags.delete(tag.id);
  }
}

export const undoItemCreated: Inverse = ({ op, row }) => {
  const { createdTags } = parseData(row, ItemCreatedData);
  const item = op.repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  op.repos.jobs.deleteQueuedForItems([item.id]);
  op.repos.items.delete(item.id);
  recordActivity(op, {
    action: "trash.purged",
    targetType: "trash",
    targetId: "trash",
    data: { itemIds: [item.id], reason: "undo" },
  });
  removeUnusedTags(op, createdTags ?? []);
};

export const undoItemUpdated: Inverse = ({ op, row }) => {
  const data = parseData(row, ItemUpdatedData);
  const current = op.repos.items.findById(row.targetId);
  if (!current) throw undoConflict(row, "the item was deleted since");
  const changed = () => undoConflict(row, `${quote(current.title)} changed since`, current.title);

  const revision: ItemRevision = {};
  if (data.title) {
    if (current.title !== data.title.to) throw changed();
    if (data.title.from !== undefined) revision.title = data.title.from;
    if (data.titleSource?.from) revision.titleSource = data.titleSource.from;
  }
  if (data.status) {
    if (current.status !== data.status.to) throw changed();
    if (data.status.from) revision.status = data.status.from;
  }
  if (data.projectId) {
    if (current.project?.id !== data.projectId.to) throw changed();
    const from = data.projectId.from;
    if (from && !op.repos.projects.findById(from)) {
      throw undoConflict(row, "its previous project was deleted");
    }
    revision.project = from ? { kind: "set", id: from } : { kind: "clear" };
  }
  if (data.tags) {
    const { added, removed } = data.tags;
    const stillAdded = added.every((t) => current.tags.includes(t));
    const stillRemoved = removed.every((t) => !current.tags.includes(t));
    if (!stillAdded || !stillRemoved) throw changed();
    revision.addTags = removed;
    revision.removeTags = added;
  }
  reviseItem(op, current, revision);
  removeUnusedTags(op, data.tags?.created ?? []);
};

export const undoItemDeleted: Inverse = ({ op, row, enqueue }) => {
  const { deletionId } = parseData(row, DeletionRefData);
  const item = op.repos.trash.findItem(row.targetId);
  if (!item || item.deletionId !== deletionId) {
    throw undoConflict(row, "the item is no longer in the trash");
  }
  restoreItems(op, enqueue, [item]);
};

export const undoItemRestored: Inverse = ({ op, row, fallbackDeletion }) => {
  const { deletionId } = parseData(row, DeletionRefData);
  const item = op.repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  const target = op.repos.trash.findDeletion(deletionId) ? deletionId : fallbackDeletion();
  trashItems(op, [item.id], target);
};
