import type { QueryFilter } from "./query-filter.js";
import type { QueryText } from "./query-text.js";

export type ParsedQuery = {
  text: QueryText;
  filters: QueryFilter[];
};
