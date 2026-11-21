import type { ItemSort } from "@hako/schemas";

export const searchSorts = ["relevance", "newest", "oldest"] as const satisfies ItemSort[];

export const searchSortLabels = {
  relevance: "Best match",
  newest: "Newest first",
  oldest: "Oldest first",
} satisfies Partial<Record<ItemSort, string>>;
