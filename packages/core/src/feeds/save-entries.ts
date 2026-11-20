import type { FeedEntryRecord } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { recordActivity } from "../activity/record-activity.js";
import { ValidationError } from "../errors.js";
import { saveUrl } from "../items/save-url.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { toStatesData } from "./entry-states.js";
import type { EntrySaveResult } from "./models/entry-save-result.js";

// Saves each entry through the item create path and links the entry to the item.
export function saveEntries(
  op: OperationScope,
  enqueue: EnqueueJob,
  entries: Pick<FeedEntryRecord, "id" | "feedId" | "url" | "title">[],
  projectId?: string,
): Map<string, EntrySaveResult> {
  const { repos, runtime } = op;
  const results = new Map<string, EntrySaveResult>();
  for (const entry of entries) {
    if (!entry.url) {
      throw new ValidationError("entry_has_no_url", "This entry has no link to save", {
        id: entry.id,
      });
    }
    const saved = saveUrl(op, enqueue, {
      url: entry.url,
      title: entry.title,
      sourceFeedId: entry.feedId,
      ...(projectId && { projectId }),
    });
    const before = repos.feedEntries.states([entry.id]);
    repos.feedEntries.setOutcome([entry.id], "saved", runtime.now(), saved.item.id);
    recordActivity(op, {
      action: "feed_entry.saved",
      targetType: "feed_entry",
      targetId: entry.id,
      data: { ...toStatesData(before), itemId: saved.item.id },
    });
    results.set(
      entry.id,
      saved.created ? "created" : saved.restoredFromTrash ? "restored" : "existing",
    );
  }
  return results;
}
