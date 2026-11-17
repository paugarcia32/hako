import type { ItemStatus, ProjectFilter } from "@hako/db";

export type ItemListFilter = {
  status?: ItemStatus;
  project?: ProjectFilter;
  tag?: string;
  cursor?: string;
  limit?: number;
};
