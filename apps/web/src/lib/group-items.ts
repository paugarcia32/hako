import type { ItemGroupCount, ItemSummary } from "@hako/schemas";
import type { ItemSection } from "../models/item-section.js";

// Items arrive ordered by group, so consecutive items with the same key form one section.
export function groupItems(items: ItemSummary[], totals: ItemGroupCount[] = []): ItemSection[] {
  const sections: ItemSection[] = [];
  for (const item of items) {
    const key = item.group?.key ?? "";
    const last = sections.at(-1);
    if (last?.key === key) {
      last.items.push(item);
      continue;
    }
    const total = totals.find((t) => t.key === key);
    sections.push({
      key,
      label: item.group?.label ?? "",
      count: total?.count ?? 0,
      items: [item],
    });
  }
  return sections.map((s) => ({ ...s, count: Math.max(s.count, s.items.length) }));
}
