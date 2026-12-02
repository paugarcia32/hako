import type { FoldList } from "../models/fold-list.js";
import type { FoldingEntry } from "../models/folding-entry.js";
import type { LeavingItem } from "../models/leaving-item.js";

export function foldingEntries<T extends { id: string }>(
  items: T[],
  leaving: Iterable<LeavingItem<T>>,
  returning: ReadonlySet<string>,
): FoldingEntry<T>[] {
  const entries: FoldingEntry<T>[] = items.map((item) =>
    returning.has(item.id) ? { item, fold: "entering" } : { item },
  );
  for (const { item, after, index } of leaving) {
    if (entries.some((entry) => entry.item.id === item.id)) continue;
    const afterIndex = entries.findIndex((entry) => entry.item.id === after);
    const at = afterIndex === -1 ? Math.min(index, entries.length) : afterIndex + 1;
    entries.splice(at, 0, { item, fold: "leaving" });
  }
  return entries;
}

export function emptyFoldList<T>(items: T[], ids: string, resetKey: string): FoldList<T> {
  return { ids, items, resetKey, leaving: new Map(), left: new Set(), returning: new Set() };
}

export function nextFoldList<T extends { id: string }>(
  list: FoldList<T>,
  items: T[],
  ids: string,
  resetKey: string,
): FoldList<T> {
  if (list.resetKey !== resetKey) return emptyFoldList(items, ids, resetKey);
  const present = new Set(items.map((item) => item.id));
  const returning = new Set([...list.left].filter((id) => present.has(id)));
  const left = new Set([...list.left].filter((id) => !present.has(id)));
  const leaving = new Map([...list.leaving].filter(([id]) => !present.has(id)));
  list.items.forEach((item, index) => {
    if (present.has(item.id)) return;
    leaving.set(item.id, { item, after: list.items[index - 1]?.id, index });
    left.add(item.id);
  });
  return { ids, items, resetKey, leaving, left, returning };
}
