import type { Store } from "@hako/db";
import type { FetchImage } from "@hako/extractors";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";
import type { AssetStore } from "./asset-store.js";

export type ImageDeps = RuntimeDeps & {
  store: Store;
  enqueue: EnqueueJob;
  assets: AssetStore;
  fetchImage: FetchImage;
  // Limit for images the user uploads; fetched images keep the default.
  maxUploadBytes?: number;
};
