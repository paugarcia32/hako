import type { Store } from "@hako/db";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type OperationDeps = RuntimeDeps & { store: Store };
