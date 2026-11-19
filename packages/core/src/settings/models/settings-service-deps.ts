import type { Store } from "@hako/db";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type SettingsServiceDeps = RuntimeDeps & { store: Store };
