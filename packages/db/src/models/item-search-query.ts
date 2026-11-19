import type { ItemFilter } from "./item-filter.js";
import type { ItemGroupBy } from "./item-group-by.js";
import type { SearchText } from "./search-text.js";

export type ItemSearchQuery = {
  text: SearchText;
  filters: ItemFilter[];
  groupBy: ItemGroupBy;
  offset: number;
  limit: number;
};
