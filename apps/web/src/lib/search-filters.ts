import { parseQuery, serializeFilter } from "@hako/query";
import { withFilters } from "./query-filters.js";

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
