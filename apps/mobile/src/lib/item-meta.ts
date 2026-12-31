import { domainOf, formatDuration, itemReadingTime } from "@hako/ui/format";
import { itemTypeLook } from "@hako/ui/native";
import type { ItemMetaSource } from "../models/item-meta-source.js";

export function itemSource(item: ItemMetaSource): string {
  return item.siteName ?? domainOf(item.url);
}

// "nngroup.com · 12 min read", "youtube.com · 42:10", "grafana.com · Link".
export function itemMetaLine(item: ItemMetaSource): string {
  const detail =
    item.type === "video" && item.durationSeconds !== undefined
      ? formatDuration(item.durationSeconds)
      : (itemReadingTime(item) ?? itemTypeLook[item.type].label);
  return [itemSource(item), detail].filter(Boolean).join(" · ");
}

export function sourceInitial(item: ItemMetaSource): string {
  return (itemSource(item).charAt(0) || "·").toUpperCase();
}
