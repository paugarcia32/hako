import { chunkerVersion } from "@hako/extractors";
import { indexItemJob } from "./index-item-job.js";
import type { StaleIndexesDeps } from "./models/stale-indexes-deps.js";

// Startup backfill: content saved before search existed, or chunked by an older chunker.
export function enqueueStaleIndexes({ store, enqueue }: StaleIndexesDeps): number {
  let enqueued = 0;
  for (const itemId of store.itemContent.listIdsIndexedBefore(chunkerVersion)) {
    if (enqueue(indexItemJob(itemId))) enqueued++;
  }
  return enqueued;
}
