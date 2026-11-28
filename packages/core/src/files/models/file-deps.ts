import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";
import type { AssetStore } from "../../images/models/asset-store.js";

export type FileDeps = RuntimeDeps & {
  store: Store;
  enqueue: EnqueueJob;
  assets: AssetStore;
  maxFileBytes: number;
};
