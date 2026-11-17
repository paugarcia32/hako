import type { ItemStatus } from "@hako/db";
import type { ProjectFilter } from "./project-filter.js";

export type ItemListFilter = {
  q?: string;
  status?: ItemStatus;
  project?: ProjectFilter;
  tag?: string;
  cursor?: string;
  limit?: number;
};
