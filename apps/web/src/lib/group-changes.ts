import type { OperationChange } from "@hako/schemas";
import type { TargetChangeGroup } from "../models/target-change-group.js";

export function groupChangesByTarget(changes: OperationChange[]): TargetChangeGroup[] {
  const groups = new Map<string, TargetChangeGroup>();
  for (const [i, change] of changes.entries()) {
    const target = "target" in change ? change.target : undefined;
    const key = target ? `${target.kind}:${target.id}` : `change-${i}`;
    const group = groups.get(key);
    if (group) group.changes.push(change);
    else groups.set(key, { key, ...(target && { target }), changes: [change] });
  }
  return [...groups.values()];
}
