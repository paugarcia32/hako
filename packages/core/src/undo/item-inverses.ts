import type { ActivityRecord, ItemFetchState, ItemRecord } from "@hako/db";
import { apiKeyIdOf } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { ConflictError } from "../errors.js";
import { dropItemText, storeItemText } from "../items/item-text.js";
import type { ItemRevision } from "../items/models/item-revision.js";
import { reviseItem } from "../items/revise-item.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { quote } from "../operations/quote.js";
import { restoreItems, trashItems } from "../trash/trash-actions.js";
import { DeletionRefData } from "./models/deletion-ref-data.js";
import type { Inverse } from "./models/inverse.js";
import { ItemContentSetData } from "./models/item-content-set-data.js";
import { ItemCreatedData } from "./models/item-created-data.js";
import { ItemRestoredData } from "./models/item-restored-data.js";
import { ItemUpdatedData } from "./models/item-updated-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

// Tags the undone change created on the fly go too, unless something uses them since.
function removeUnusedTags(op: OperationScope, names: string[]): void {
  for (const tag of op.repos.tags.findByNames(names)) {
    if (op.repos.tags.listItemIds(tag.id).length === 0) op.repos.tags.delete(tag.id);
  }
}

// An agent's save may be days old: it goes to the trash, and only while nothing touched it since.
function trashAgentItem(
  op: OperationScope,
  row: ActivityRecord,
  item: ItemRecord,
  deletion: () => string,
) {
  const operation = op.repos.operations.findById(row.operationId);
  if (!operation || op.repos.activity.hasLaterActivity(row, operation)) {
    throw undoConflict(row, `${quote(item.title)} changed since`, item.title);
  }
  trashItems(op, [item.id], deletion());
}

export const undoItemCreated: Inverse = ({ op, row, fallbackDeletion }) => {
  const { createdTags } = parseData(row, ItemCreatedData);
  const item = op.repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  if (apiKeyIdOf(row.actor) !== undefined) {
    trashAgentItem(op, row, item, fallbackDeletion);
    return;
  }
  op.repos.jobs.deleteQueuedForItems([item.id]);
  op.repos.feedEntries.resetForItems([item.id]);
  op.repos.items.delete(item.id);
  recordActivity(op, {
    action: "trash.purged",
    targetKind: "trash",
    targetId: "trash",
    data: { itemIds: [item.id], reason: "undo" },
  });
  removeUnusedTags(op, createdTags ?? []);
};

// Rows a project deletion or restore wrote for its items are undone by the project row.
function byProjectDeletion(row: { data: Record<string, unknown> }): boolean {
  return row.data.reason === "project.deleted" || row.data.reason === "project.restored";
}

export const undoItemUpdated: Inverse = ({ op, row, enqueue }) => {
  if (byProjectDeletion(row)) return;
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
  if (data.description) {
    if (current.description !== data.description.to) throw changed();
    revision.description = data.description.from ?? "";
  }
  if (data.url) {
    if (current.url !== data.url.to) throw changed();
    if (data.url.from) revision.url = data.url.from;
  }
  if (data.editedFields) {
    revision.editedFields = data.editedFields.from ?? [];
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
  try {
    reviseItem(op, current, revision, enqueue);
  } catch (err) {
    if (err instanceof ConflictError && err.code === "item_exists") {
      throw undoConflict(row, "its previous URL belongs to another item now", current.title);
    }
    throw err;
  }
  removeUnusedTags(op, data.tags?.created ?? []);
};

export const undoItemContentSet: Inverse = ({ op, row }) => {
  const data = parseData(row, ItemContentSetData);
  const { repos } = op;
  const current = repos.items.findById(row.targetId);
  if (!current) throw undoConflict(row, "the item was deleted since");
  const content = repos.itemContent.find(current.id);
  if (content?.extractedAt.getTime() !== data.extractedAt) {
    throw undoConflict(row, `the text of ${quote(current.title)} changed since`, current.title);
  }
  if (data.previous) {
    storeItemText(repos, current.id, {
      contentMd: data.previous.contentMd,
      wordCount: data.previous.wordCount,
      extractedAt: new Date(data.previous.extractedAt),
    });
  } else {
    dropItemText(repos, current.id);
  }
  const state: ItemFetchState = {
    type: data.type.from,
    fetchStatus: data.fetchStatus,
    updatedAt: op.runtime.now(),
  };
  if (data.fetchError) state.fetchError = data.fetchError;
  if (data.fetchedVia) state.fetchedVia = data.fetchedVia;
  repos.items.setFetchState(current.id, state);
  if (!data.wasEdited) {
    repos.items.setEditedFields(
      current.id,
      current.editedFields.filter((f) => f !== "content"),
    );
  }
};

export const undoItemDeleted: Inverse = ({ op, row, enqueue }) => {
  if (byProjectDeletion(row)) return;
  const { deletionId } = parseData(row, DeletionRefData);
  const item = op.repos.trash.findItem(row.targetId);
  if (!item || item.deletionId !== deletionId) {
    throw undoConflict(row, "the item is no longer in the trash");
  }
  restoreItems(op, enqueue, [item]);
};

export const undoItemRestored: Inverse = ({ op, row, fallbackDeletion }) => {
  if (byProjectDeletion(row)) return;
  const { deletionId, projectCleared } = parseData(row, ItemRestoredData);
  const { repos } = op;
  const item = repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  const target = repos.trash.findDeletion(deletionId) ? deletionId : fallbackDeletion();
  trashItems(op, [item.id], target);
  // Back in its project's deletion, it points to the project again.
  if (projectCleared && repos.trash.findProject(projectCleared)?.deletionId === target) {
    repos.items.assignProject([item.id], projectCleared);
  }
};
