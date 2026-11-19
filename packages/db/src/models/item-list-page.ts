import type { ItemCursor } from "./item-cursor.js";
import type { ItemRecord } from "./item-record.js";

export type ItemListPage = {
  items: ItemRecord[];
  next?: ItemCursor;
};
