import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type FeedEntryServiceDeps = RuntimeDeps & { store: Store; enqueue: EnqueueJob };
