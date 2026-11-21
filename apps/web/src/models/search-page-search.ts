import { z } from "zod";
import { ItemPanelSearch } from "./item-panel-search.js";

export const SearchPageSearch = ItemPanelSearch.extend({ q: z.string().catch("") });
export type SearchPageSearch = z.infer<typeof SearchPageSearch>;
