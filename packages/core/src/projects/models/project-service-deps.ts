import type { Store } from "@hako/db";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type ProjectServiceDeps = RuntimeDeps & {
  store: Store;
};
