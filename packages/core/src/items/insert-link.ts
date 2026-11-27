import type { ItemRow } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { actorRef } from "../activity/actor-ref.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { resolveTagIds } from "../tags/resolve-tags.js";
import { defaultTitle } from "./default-title.js";
import type { NewLink } from "./models/new-link.js";
import { statusTimestamps } from "./status-timestamps.js";

// Writes a new link item with its tags and queues its fetch. Callers check for duplicates
// and record the activity.
export function insertLink(op: OperationScope, enqueue: EnqueueJob, link: NewLink): ItemRow {
  const { repos, runtime } = op;
  const now = runtime.now();
  const createdAt = link.createdAt ?? now;
  const status = link.status ?? "inbox";
  const row: ItemRow = {
    id: runtime.newId(),
    url: link.url.trim(),
    urlNormalized: link.urlNormalized,
    title: link.title?.trim() || defaultTitle(link.url),
    titleSource: "default",
    type: "link",
    status,
    createdBy: actorRef(op.actor),
    fetchStatus: link.fetch === false ? "skipped" : "pending",
    createdAt,
    updatedAt: now,
    ...statusTimestamps({}, status, createdAt),
  };
  if (link.description) row.description = link.description;
  if (link.imageUrl) row.imageUrl = link.imageUrl;
  if (link.projectId) row.projectId = link.projectId;
  if (link.sourceFeedId) row.sourceFeedId = link.sourceFeedId;

  repos.items.insert(row);
  repos.items.setTags(row.id, resolveTagIds(op, link.tagNames), now);
  if (link.fetch !== false) enqueue({ ...fetchItemJob(row.id), ...link.fetch }, repos.jobs);
  return row;
}
