import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";
import type { AssetStore } from "../../images/models/asset-store.js";
import type { ItemService } from "../../items/models/item-service.js";
import type { ExportFileStore } from "./export-file-store.js";

export type ExportRuntime = RuntimeDeps & {
  store: Store;
  enqueue: EnqueueJob;
  files: ExportFileStore;
  assets: AssetStore;
  items: ItemService;
};
