import type { ItemRow, ItemStatus } from "@hako/db";

export function statusTimestamps(
  current: Pick<ItemRow, "readAt" | "archivedAt">,
  status: ItemStatus,
  now: Date,
): Pick<ItemRow, "readAt" | "archivedAt"> {
  const readAt = status === "inbox" ? current.readAt : (current.readAt ?? now);
  const archivedAt = status === "archived" ? (current.archivedAt ?? now) : undefined;
  return { readAt, archivedAt };
}
