import type { ItemGroupBy, ItemSort, ItemStatus } from "@hako/db";
import type { ProjectFilter } from "./project-filter.js";

export type ItemListFilter = {
  q?: string;
  status?: ItemStatus;
  project?: ProjectFilter;
  tag?: string;
  sort?: ItemSort;
  groupBy?: ItemGroupBy;
  cursor?: string;
  limit?: number;
};
