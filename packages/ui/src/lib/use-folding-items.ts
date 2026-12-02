import { useEffect, useState } from "react";
import type { FoldingEntry } from "../models/folding-entry.js";
import { emptyFoldList, foldingEntries, nextFoldList } from "./folding-entries.js";

function durationBase(): number {
  return Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--duration-base"),
  );
}

// Keeps removed items in place while they fold, and marks items that come back (Undo) as entering.
// A new `resetKey` (another filter or page) swaps the list without folding.
export function useFoldingItems<T extends { id: string }>(
  items: T[],
  resetKey: string,
): FoldingEntry<T>[] {
  const ids = items.map((item) => item.id).join(" ");
  const [list, setList] = useState(() => emptyFoldList(items, ids, resetKey));
  // Derived during render, so a removed row never unmounts before it starts folding.
  let current = list;
  if (list.ids !== ids || list.resetKey !== resetKey) {
    current = nextFoldList(list, items, ids, resetKey);
    setList(current);
  }

  const { leaving } = current;
  useEffect(() => {
    if (leaving.size === 0) return;
    const timer = setTimeout(
      () => setList((latest) => ({ ...latest, leaving: new Map() })),
      durationBase(),
    );
    return () => clearTimeout(timer);
  }, [leaving]);

  return foldingEntries(items, leaving.values(), current.returning);
}
