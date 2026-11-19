import {
  type ActivityData,
  type ItemRecord,
  type ItemRow,
  type Repositories,
  tagNameKey,
} from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { NotFoundError } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { acceptTags } from "../tags/accept-tags.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagIds, resolveTagNames } from "../tags/resolve-tags.js";
import type { ItemRevision } from "./models/item-revision.js";
import { statusTimestamps } from "./status-timestamps.js";

function toRow({ project, tags: _tags, ...item }: ItemRecord): ItemRow {
  return project ? { ...item, projectId: project.id } : item;
}

export function requireLiveItem(repos: Repositories, id: string): ItemRecord {
  const item = repos.items.findById(id);
  if (!item) throw new NotFoundError("item_not_found", "Item not found", { id });
  return item;
}

export function requireProjectId(repos: Repositories, id: string): void {
  if (!repos.projects.findById(id)) {
    throw new NotFoundError("project_not_found", "Project not found", { id });
  }
}

// Applies the changes that differ from the item and records one `item.updated` row with
// `{ from, to }` per field and `{ added, removed }` for tags, so the change can be undone.
export function reviseItem(
  op: OperationScope,
  current: ItemRecord,
  revision: ItemRevision,
): { item: ItemRecord; data: ActivityData } {
  const { repos, runtime } = op;
  const now = runtime.now();
  const next = toRow(current);
  const data: ActivityData = {};

  if (revision.title !== undefined && revision.title !== current.title) {
    next.title = revision.title;
    next.titleSource = revision.titleSource ?? "user";
    data.title = fieldChange(current.title, next.title);
    data.titleSource = fieldChange(current.titleSource, next.titleSource);
  }

  if (revision.status !== undefined && revision.status !== current.status) {
    next.status = revision.status;
    Object.assign(next, statusTimestamps(current, revision.status, now));
    data.status = fieldChange(current.status, revision.status);
  }

  if (revision.project) {
    const to = revision.project.kind === "set" ? revision.project.id : undefined;
    if (to !== current.project?.id) {
      if (to) requireProjectId(repos, to);
      next.projectId = to;
      data.projectId = fieldChange(current.project?.id, to);
    }
  }

  const adding = resolveTagNames(repos, revision.addTags ?? []);
  const addingKeys = new Set(adding.names.map(tagNameKey));
  const removingKeys = new Set(normalizeTagNames(revision.removeTags ?? []).map(tagNameKey));
  const currentKeys = new Set(current.tags.map(tagNameKey));
  const added = adding.names.filter((t) => !currentKeys.has(tagNameKey(t)));
  const removed = current.tags.filter(
    (t) => removingKeys.has(tagNameKey(t)) && !addingKeys.has(tagNameKey(t)),
  );
  if (added.length > 0 || removed.length > 0) {
    const missing = new Set(adding.missing.map(tagNameKey));
    const created = added.filter((t) => missing.has(tagNameKey(t)));
    const tagNames = normalizeTagNames([
      ...current.tags.filter((t) => !removed.includes(t)),
      ...added,
    ]);
    const addedKeys = new Set(added.map(tagNameKey));
    acceptTags(
      op,
      adding.existing.filter((t) => addedKeys.has(tagNameKey(t.name))),
      "assigned",
    );
    repos.items.setTags(current.id, resolveTagIds(op, tagNames), now);
    data.tags = created.length > 0 ? { added, removed, created } : { added, removed };
  }

  if (Object.keys(data).length === 0) return { item: current, data };

  if (revision.reason) data.reason = revision.reason;
  next.updatedAt = now;
  repos.items.save(next);
  recordActivity(op, {
    action: "item.updated",
    targetType: "item",
    targetId: current.id,
    data,
  });
  return { item: requireLiveItem(repos, current.id), data };
}
