import type { StatusSort } from "../models/status-page-search.js";

export const statusSortLabels = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
} as const satisfies Record<StatusSort, string>;
