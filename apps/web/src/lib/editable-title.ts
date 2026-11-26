import type { ItemSummary } from "@hako/schemas";

// An untitled item's title is made up from its URL; the field stays empty and shows the URL instead.
export function editableTitle(item: Pick<ItemSummary, "title" | "untitled">): string {
  return item.untitled ? "" : item.title;
}
