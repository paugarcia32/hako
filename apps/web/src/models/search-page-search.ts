import { ItemSort } from "@hako/schemas";
import { z } from "zod";
import { ItemPanelSearch } from "./item-panel-search.js";

export const SearchPageSearch = ItemPanelSearch.extend({
  q: z.string().catch(""),
  sort: ItemSort.optional().catch(undefined),
});
export type SearchPageSearch = z.infer<typeof SearchPageSearch>;
