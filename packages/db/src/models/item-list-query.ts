import type { ItemCursor } from "./item-cursor.js";
import type { ItemFilter } from "./item-filter.js";
import type { ItemGroupBy } from "./item-group-by.js";
import type { ItemListSort } from "./item-list-sort.js";
import type { SearchText } from "./search-text.js";

export type ItemListQuery = {
  filters: ItemFilter[];
  text?: SearchText;
  sort: ItemListSort;
  groupBy: ItemGroupBy;
  after?: ItemCursor;
  limit: number;
};
