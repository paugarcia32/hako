import type { ItemSort } from "./item-sort.js";

export type ItemListSort = Exclude<ItemSort, "relevance">;
