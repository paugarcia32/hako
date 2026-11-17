import type { ItemFilter } from "./item-filter.js";
import type { SearchText } from "./search-text.js";

export type ItemSearchQuery = {
  text: SearchText;
  filters: ItemFilter[];
  offset: number;
  limit: number;
};
