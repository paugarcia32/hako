import type { Store } from "@hako/db";
import type { FetchFeed } from "@hako/extractors";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type FeedServiceDeps = RuntimeDeps & {
  store: Store;
  enqueue: EnqueueJob;
  fetchFeed: FetchFeed;
};
