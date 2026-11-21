import type { ExportScopeRecord, ItemRecord } from "@hako/db";
import type { ItemListFilter } from "../items/models/item-list-filter.js";
import type { ItemService } from "../items/models/item-service.js";
import { exportPageSize } from "./export-limits.js";

function filterOf(scope: ExportScopeRecord): ItemListFilter {
  switch (scope.kind) {
    case "library":
      return {};
    case "project":
      return { project: { kind: "id", id: scope.projectId } };
    case "query":
      return { q: scope.query };
  }
}

// The scope's live items, newest first, one page at a time (the trash is never listed).
export async function* exportItems(
  items: ItemService,
  scope: ExportScopeRecord,
): AsyncGenerator<ItemRecord[]> {
  const filter: ItemListFilter = { ...filterOf(scope), sort: "newest", limit: exportPageSize };
  let cursor: string | undefined;
  do {
    const page = items.list(cursor ? { ...filter, cursor } : filter);
    if (page.items.length > 0) yield page.items;
    cursor = page.nextCursor;
  } while (cursor);
}
