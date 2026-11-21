import { chunkerVersion } from "@hako/extractors";
import { indexItemJob } from "./index-item-job.js";
import type { StaleIndexesDeps } from "./models/stale-indexes-deps.js";

// Startup backfill: content, file text or notes saved before search existed, or chunked by an
// older chunker.
export function enqueueStaleIndexes({ store, enqueue }: StaleIndexesDeps): number {
  let enqueued = 0;
  const itemIds = new Set([
    ...store.itemContent.listIdsIndexedBefore(chunkerVersion),
    ...store.itemTranscripts.listIdsIndexedBefore(chunkerVersion),
    ...store.fileText.listItemIdsIndexedBefore(chunkerVersion),
    ...store.notes.listItemIdsIndexedBefore(chunkerVersion),
  ]);
  for (const itemId of itemIds) {
    if (enqueue(indexItemJob(itemId))) enqueued++;
  }
  return enqueued;
}
