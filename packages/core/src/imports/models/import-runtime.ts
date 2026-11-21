import type { Store } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";
import type { TrashService } from "../../trash/models/trash-service.js";
import type { ImportFileStore } from "./import-file-store.js";

export type ImportRuntime = RuntimeDeps & {
  store: Store;
  enqueue: EnqueueJob;
  files: ImportFileStore;
  maxFileBytes: number;
};

export type ImportServiceDeps = ImportRuntime & { trash: TrashService };
