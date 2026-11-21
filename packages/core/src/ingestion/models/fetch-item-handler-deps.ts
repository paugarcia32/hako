import type { Store } from "@hako/db";
import type { FetchItem } from "@hako/extractors";
import type { EnqueueJob } from "@hako/jobs";
import type { FileDeps } from "../../files/models/file-deps.js";

export type FetchItemHandlerDeps = {
  store: Store;
  fetchItem: FetchItem;
  enqueue: EnqueueJob;
  now(): Date;
  // When set, a URL that serves a file (not a page) becomes a file item; `fetchItem` must then
  // hand files up (`maxFileBytes` in its page fetcher).
  files?: FileDeps;
};
