import type { ItemListQuery } from "./item-list-query.js";
import type { ItemRecord } from "./item-record.js";
import type { ItemRow } from "./item-row.js";

export type ItemsRepository = {
  findById(id: string): ItemRecord | undefined;
  findByNormalizedUrl(urlNormalized: string): ItemRecord | undefined;
  list(query: ItemListQuery): ItemRecord[];
  insert(row: ItemRow): void;
  save(row: ItemRow): void;
  setTags(itemId: string, tagIds: string[], createdAt: Date): void;
  delete(id: string): void;
};
