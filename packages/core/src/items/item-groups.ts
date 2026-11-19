import {
  type ItemGroupCount as GroupRow,
  type ItemGroupBy,
  type ItemRecord,
  noProjectGroupKey,
} from "@hako/db";
import type { ItemGroup } from "./models/item-group.js";
import type { ItemGroupCount } from "./models/item-group-count.js";

const noProjectLabel = "No project";

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}

export function groupOf(item: ItemRecord, groupBy: Exclude<ItemGroupBy, "none">): ItemGroup {
  switch (groupBy) {
    case "status":
      return { key: item.status, label: capitalize(item.status) };
    case "type":
      return { key: item.type, label: capitalize(item.type) };
    case "project":
      return item.project
        ? { key: item.project.id, label: item.project.name }
        : { key: noProjectGroupKey, label: noProjectLabel };
  }
}

export function toGroupCount(row: GroupRow, groupBy: Exclude<ItemGroupBy, "none">): ItemGroupCount {
  const label = groupBy === "project" ? (row.projectName ?? noProjectLabel) : capitalize(row.key);
  return { key: row.key, label, count: row.count };
}
