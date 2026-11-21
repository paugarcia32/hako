import type { ActivityData, ItemRow } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import { attachNote } from "../notes/note-actions.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { quote } from "../operations/quote.js";
import { acceptTags } from "../tags/accept-tags.js";
import { resolveTagIds, resolveTagNames } from "../tags/resolve-tags.js";
import { restoreItems } from "../trash/trash-actions.js";
import { defaultTitle } from "./default-title.js";
import type { SaveUrlInput } from "./models/save-url-input.js";
import type { SavedItem } from "./models/saved-item.js";
import { normalizeUrl } from "./normalize-url.js";
import { requireLiveItem, requireProjectId, reviseItem } from "./revise-item.js";

// The one way a URL becomes an item: an existing item is returned as is, a trashed one is
// restored, otherwise a new item is created and queued for fetching.
export function saveUrl(op: OperationScope, enqueue: EnqueueJob, input: SaveUrlInput): SavedItem {
  const saved = saveItem(op, enqueue, input);
  if (!input.note) return saved;
  attachNote(op, saved.item, input.note);
  return { ...saved, item: requireLiveItem(op.repos, saved.item.id) };
}

function saveItem(op: OperationScope, enqueue: EnqueueJob, input: SaveUrlInput): SavedItem {
  const { repos, runtime } = op;
  const urlNormalized = normalizeUrl(input.url);
  const existing = repos.items.findByNormalizedUrl(urlNormalized);
  if (existing) return { item: existing, created: false };

  const trashed = repos.trash.findItemByNormalizedUrl(urlNormalized);
  if (trashed) {
    if (input.projectId) requireProjectId(repos, input.projectId);
    restoreItems(op, enqueue, [trashed], "resaved");
    const { item } = reviseItem(op, requireLiveItem(repos, trashed.id), {
      ...(input.projectId && { project: { kind: "set", id: input.projectId } }),
      addTags: input.tags ?? [],
    });
    op.setLabel(`Restored ${quote(item.title)} from trash`);
    return { item, created: false, restoredFromTrash: true };
  }

  if (input.projectId) requireProjectId(repos, input.projectId);
  const {
    names: tagNames,
    existing: existingTags,
    missing: createdTags,
  } = resolveTagNames(repos, input.tags ?? []);
  const now = runtime.now();
  const row: ItemRow = {
    id: runtime.newId(),
    url: input.url.trim(),
    urlNormalized,
    title: input.title?.trim() || defaultTitle(input.url),
    titleSource: "default",
    type: "link",
    status: "inbox",
    source: actorRef(op.actor),
    fetchStatus: "pending",
    createdAt: now,
    updatedAt: now,
  };
  if (input.projectId) row.projectId = input.projectId;
  if (input.sourceFeedId) row.sourceFeedId = input.sourceFeedId;

  repos.items.insert(row);
  acceptTags(op, existingTags, "assigned");
  repos.items.setTags(row.id, resolveTagIds(op, tagNames), now);
  enqueue(fetchItemJob(row.id), repos.jobs);

  const data: ActivityData = { url: input.url.trim() };
  if (row.projectId) data.projectId = row.projectId;
  if (tagNames.length > 0) data.tags = tagNames;
  if (createdTags.length > 0) data.createdTags = createdTags;
  recordActivity(op, { action: "item.created", targetType: "item", targetId: row.id, data });

  return { item: requireLiveItem(repos, row.id), created: true };
}
