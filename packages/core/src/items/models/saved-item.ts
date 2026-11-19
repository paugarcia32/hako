import type { ItemRecord } from "@hako/db";

export type SavedItem = {
  item: ItemRecord;
  created: boolean;
  restoredFromTrash?: boolean;
};
