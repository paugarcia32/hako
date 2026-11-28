import { contentJobFor } from "./content-job.js";
import type { PendingFetchesDeps } from "./models/pending-fetches-deps.js";

export function enqueuePendingFetches({ store, enqueue }: PendingFetchesDeps): number {
  let enqueued = 0;
  for (const item of store.items.findByIds(store.items.listIdsByFetchStatus("pending"))) {
    if (enqueue(contentJobFor(item))) enqueued++;
  }
  return enqueued;
}
