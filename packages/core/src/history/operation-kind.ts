import type { ActivityRecord } from "@hako/db";
import type { OperationKind } from "@hako/schemas";
import { ItemUpdatedData } from "../undo/models/item-updated-data.js";

function itemUpdatedKind(row: ActivityRecord): OperationKind {
  const data = ItemUpdatedData.safeParse(row.data);
  if (!data.success) return "other";
  if (data.data.status?.to === "archived") return "archive";
  if (data.data.projectId) return "move";
  if (data.data.tags) return "tag";
  return "other";
}

function kindOfRow(row: ActivityRecord): OperationKind {
  switch (row.action) {
    case "item.created":
    case "feed_entry.saved":
      return "save";
    case "item.note_set":
    case "item.note_added":
    case "item.note_deleted":
      return "note";
    case "tag.merged":
      return "merge";
    case "item.updated":
      return itemUpdatedKind(row);
    default:
      return row.action.startsWith("tag.") ? "tag" : "other";
  }
}

// The first row that says what the operation was about decides.
export function operationKindOf(rows: ActivityRecord[]): OperationKind {
  for (const row of rows) {
    const kind = kindOfRow(row);
    if (kind !== "other") return kind;
  }
  return "other";
}
