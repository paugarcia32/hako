import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";

export type StaleIndexesDeps = {
  store: Store;
  enqueue: EnqueueJob;
};
