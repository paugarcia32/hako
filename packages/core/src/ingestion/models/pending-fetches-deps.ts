import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";

export type PendingFetchesDeps = {
  store: Store;
  enqueue: EnqueueJob;
};
