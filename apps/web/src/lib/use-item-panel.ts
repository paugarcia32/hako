import { useNavigate, useSearch } from "@tanstack/react-router";
import { ItemPanelSearch } from "../models/item-panel-search.js";

export function useItemPanel() {
  const search = useSearch({ strict: false });
  const { item } = ItemPanelSearch.parse(search);
  const navigate = useNavigate();

  function show(id: string | undefined) {
    void navigate({
      to: ".",
      search: { ...search, item: id, at: undefined, find: undefined },
      replace: id !== undefined && item !== undefined,
      resetScroll: false,
    });
  }

  return { itemId: item, open: (id: string) => show(id), close: () => show(undefined) };
}
