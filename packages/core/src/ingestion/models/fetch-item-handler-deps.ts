import type { Store } from "@hako/db";
import type { FetchItem } from "@hako/extractors";
import type { EnqueueJob } from "@hako/jobs";

export type FetchItemHandlerDeps = {
  store: Store;
  fetchItem: FetchItem;
  enqueue: EnqueueJob;
  now(): Date;
};
