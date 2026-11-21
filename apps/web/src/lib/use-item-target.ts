import { useSearch } from "@tanstack/react-router";
import { ItemPanelSearch } from "../models/item-panel-search.js";
import type { ItemTarget } from "../models/item-target.js";

export function useItemTarget(): ItemTarget {
  const { at, find } = ItemPanelSearch.parse(useSearch({ strict: false }));
  return { at, find };
}
