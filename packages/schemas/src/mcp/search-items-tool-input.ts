import { z } from "zod";
import { ItemListQuery } from "../items/item-list-query.js";

export const maxToolSearchResults = 50;

export const SearchItemsToolInput = z.object({
  q: ItemListQuery.shape.q.describe("Words and filters, e.g. `sqlite tag:databases type:article`"),
  status: ItemListQuery.shape.status,
  project: ItemListQuery.shape.project.describe("A project id, or `none` for items without one"),
  sort: ItemListQuery.shape.sort.describe("Default: relevance with words, newest without"),
  limit: z.number().int().min(1).max(maxToolSearchResults).default(20),
  cursor: ItemListQuery.shape.cursor.describe("The cursor given by the previous page"),
});
export type SearchItemsToolInput = z.infer<typeof SearchItemsToolInput>;
