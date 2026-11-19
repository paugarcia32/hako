import type { TagRecord } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { TagAcceptReason } from "./models/tag-accept-reason.js";

// Only the web session confirms tags; whatever an API key does leaves them suggested.
export function acceptTags(op: OperationScope, tags: TagRecord[], reason: TagAcceptReason): void {
  if (op.actor.kind !== "user") return;
  const suggested = tags.filter((t) => t.status === "suggested");
  if (suggested.length === 0) return;
  op.repos.tags.setStatus(
    suggested.map((t) => t.id),
    "confirmed",
    op.runtime.now(),
  );
  for (const tag of suggested) {
    recordActivity(op, {
      action: "tag.accepted",
      targetType: "tag",
      targetId: tag.id,
      data: { name: tag.name, reason, status: fieldChange("suggested", "confirmed") },
    });
  }
}
