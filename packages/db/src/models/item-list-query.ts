import type { ItemCursor } from "./item-cursor.js";
import type { ItemStatus } from "./item-status.js";
import type { ProjectFilter } from "./project-filter.js";

export type ItemListQuery = {
  status?: ItemStatus;
  project?: ProjectFilter;
  tag?: string;
  after?: ItemCursor;
  limit: number;
};
