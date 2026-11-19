import { z } from "zod";
import { TagListFilter } from "./tag-list-filter.js";
import { TagListSort } from "./tag-list-sort.js";

export const TagListQuery = z.object({
  filter: TagListFilter.default("all"),
  sort: TagListSort.default("most_used"),
});
export type TagListQuery = z.infer<typeof TagListQuery>;
