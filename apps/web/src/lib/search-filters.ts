import { parseQuery, serializeFilter } from "@hako/query";
import { withFilters } from "./query-filters.js";

// One entry per filter in the query, in order; `index` is what removeFilterAt takes.
export function filterChips(query: string): { index: number; label: string }[] {
  return parseQuery(query).filters.map((filter, index) => ({
    index,
    label: serializeFilter(filter),
  }));
}

export function removeFilterAt(query: string, index: number): string {
  const parsed = parseQuery(query);
  return withFilters(
    parsed,
    parsed.filters.filter((_, i) => i !== index),
  );
}
