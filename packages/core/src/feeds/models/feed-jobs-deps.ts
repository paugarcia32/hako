import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";

export type FeedJobsDeps = { store: Store; enqueue: EnqueueJob; now(): Date };
