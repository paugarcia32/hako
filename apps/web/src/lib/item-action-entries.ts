import type { ItemStatus } from "@hako/schemas";
import type { ItemActionEntry } from "../models/item-action-entry.js";

export function itemActionEntries(status: ItemStatus): ItemActionEntry[] {
  return [
    ...(status === "inbox" ? [{ id: "read", label: "Mark read", icon: "check" } as const] : []),
    status === "archived"
      ? ({ id: "unarchive", label: "Unarchive", icon: "inbox" } as const)
      : ({ id: "archive", label: "Archive", icon: "archive" } as const),
    { id: "move", label: "Move to project…", icon: "move" },
    { id: "tag", label: "Tag…", icon: "tag" },
    { id: "delete", label: "Delete", icon: "trash" },
  ];
}
