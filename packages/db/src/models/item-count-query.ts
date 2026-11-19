import type { ItemFilter } from "./item-filter.js";
import type { SearchText } from "./search-text.js";

export type ItemCountQuery = {
  filters: ItemFilter[];
  text?: SearchText;
};
