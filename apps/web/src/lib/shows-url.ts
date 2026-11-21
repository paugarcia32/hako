import type { ItemSummary } from "@hako/schemas";

// Until the item has a real title, its URL says more than the placeholder title would.
export function showsUrl(item: ItemSummary): boolean {
  if (!item.url) return false;
  return item.fetchStatus === "pending" || item.untitled;
}
