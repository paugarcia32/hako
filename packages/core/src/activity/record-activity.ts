import type { Repositories } from "@hako/db";
import type { RuntimeDeps } from "../common/models/runtime-deps.js";
import { actorRef } from "./actor-ref.js";
import type { ActivityEntry } from "./models/activity-entry.js";

export function recordActivity(
  repos: Repositories,
  { now, newId }: RuntimeDeps,
  entry: ActivityEntry,
): void {
  repos.activity.insert({
    id: newId(),
    actor: actorRef(entry.actor),
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    data: entry.data,
    createdAt: now(),
  });
}
