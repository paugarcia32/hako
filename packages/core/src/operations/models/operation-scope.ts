import type { Repositories } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { RuntimeDeps } from "../../common/models/runtime-deps.js";

export type OperationScope = {
  id: string;
  actor: Actor;
  repos: Repositories;
  runtime: RuntimeDeps;
  setLabel(label: string): void;
};
