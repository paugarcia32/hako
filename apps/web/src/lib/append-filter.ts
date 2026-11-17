import { quoteFilterValue } from "@hako/query";

export function appendFilter(query: string, key: string, value: string): string {
  const filter = `${key}:${quoteFilterValue(value)}`;
  const current = query.trim();
  if (current.split(/\s+/).includes(filter)) return current;
  return current ? `${current} ${filter}` : filter;
}
