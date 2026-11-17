import type { ItemCursor } from "./item-cursor.js";
import type { ItemFilter } from "./item-filter.js";

export type ItemListQuery = {
  filters: ItemFilter[];
  after?: ItemCursor;
  limit: number;
};
