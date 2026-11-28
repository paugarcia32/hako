import type { ItemSummary } from "@hako/schemas";

export function showsUrl(item: ItemSummary): boolean {
  if (!item.url) return false;
  return item.fetchStatus === "pending" || item.untitled;
}
