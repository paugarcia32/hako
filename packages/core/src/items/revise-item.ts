import {
  type ActivityData,
  editableFields,
  type ItemRecord,
  type ItemRow,
  type Repositories,
  tagNameKey,
} from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { ConflictError, notFound, ValidationError } from "../errors.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { acceptTags } from "../tags/accept-tags.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagIds, resolveTagNames } from "../tags/resolve-tags.js";
import type { ItemExistsDetailsData } from "./models/item-exists-details-data.js";
import type { ItemRevision } from "./models/item-revision.js";
import { normalizeUrl } from "./normalize-url.js";
import { statusTimestamps } from "./status-timestamps.js";

function toRow({ project, tags: _tags, ...item }: ItemRecord): ItemRow {
  return project ? { ...item, projectId: project.id } : item;
}

export function requireLiveItem(repos: Repositories, id: string): ItemRecord {
  const item = repos.items.findById(id);
  if (!item) throw notFound("item", id);
  return item;
}

// Another item, live or in the trash, already has this URL.
function assertUrlFree(repos: Repositories, urlNormalized: string): void {
  const live = repos.items.findByNormalizedUrl(urlNormalized);
  const trashed = live ? undefined : repos.trash.findItemByNormalizedUrl(urlNormalized);
  const other = live ?? trashed;
  if (!other) return;
  const details: ItemExistsDetailsData = { id: other.id, inTrash: trashed !== undefined };
  throw new ConflictError(
    "item_exists",
    trashed ? "This URL is in the trash" : "This URL is already saved",
    details,
  );
}

export function requireProjectId(repos: Repositories, id: string): void {
  if (!repos.projects.findById(id)) {
    throw notFound("project", id);
  }
}

// Applies the changes that differ from the item and records one `item.updated` row with
// `{ from, to }` per field and `{ added, removed }` for tags, so the change can be undone.
export function reviseItem(
  op: OperationScope,
  current: ItemRecord,
  revision: ItemRevision,
  // Needed when the revision changes the URL: the item is fetched again.
  enqueue?: EnqueueJob,
): { item: ItemRecord; data: ActivityData } {
  const { repos, runtime } = op;
  const now = runtime.now();
  const next = toRow(current);
  const data: ActivityData = {};

  const edited = new Set(current.editedFields);

  if (revision.title !== undefined && revision.title !== current.title) {
    next.title = revision.title;
    next.titleSource = revision.titleSource ?? "user";
    data.title = fieldChange(current.title, next.title);
    data.titleSource = fieldChange(current.titleSource, next.titleSource);
    if (next.titleSource === "user") edited.add("title");
  }

  if (revision.description !== undefined) {
    const description = revision.description.trim() || undefined;
    if (description !== current.description) {
      next.description = description;
      data.description = fieldChange(current.description, description);
      edited.add("description");
    }
  }

  let refetch = false;
  if (revision.url !== undefined) {
    if (current.type === "file") {
      throw new ValidationError("file_has_no_url", "A file has no URL to change", {
        id: current.id,
      });
    }
    const urlNormalized = normalizeUrl(revision.url);
    if (urlNormalized !== current.urlNormalized) {
      assertUrlFree(repos, urlNormalized);
      next.url = revision.url.trim();
      next.urlNormalized = urlNormalized;
      data.url = fieldChange(current.url, next.url);
      // Pasted text belongs to the item, whatever its URL: no need to fetch it again.
      refetch = !current.editedFields.includes("content");
    }
  }

  const editedFields = revision.editedFields ?? editableFields.filter((f) => edited.has(f));
  if (editedFields.join() !== current.editedFields.join()) {
    next.editedFields = editedFields;
    data.editedFields = fieldChange(current.editedFields, editedFields);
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
  if (refetch) {
    if (!enqueue) throw new Error("Changing an item's URL needs the job queue to fetch it again");
    repos.items.setFetchStatus(current.id, "pending");
    enqueue(fetchItemJob(current.id), repos.jobs);
  }
  recordActivity(op, {
    action: "item.updated",
    targetKind: "item",
    targetId: current.id,
    data,
  });
  return { item: requireLiveItem(repos, current.id), data };
}
