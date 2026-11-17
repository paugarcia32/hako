import type { FetchStatus } from "./fetch-status.js";
import type { ItemFetchResult } from "./item-fetch-result.js";
import type { ItemListQuery } from "./item-list-query.js";
import type { ItemRecord } from "./item-record.js";
import type { ItemRow } from "./item-row.js";

export type ItemsRepository = {
  findById(id: string): ItemRecord | undefined;
  findByIds(ids: string[]): ItemRecord[];
  findByNormalizedUrl(urlNormalized: string): ItemRecord | undefined;
  list(query: ItemListQuery): ItemRecord[];
  listIdsByFetchStatus(status: FetchStatus): string[];
  insert(row: ItemRow): void;
  save(row: ItemRow): void;
  saveFetchResult(id: string, result: ItemFetchResult): void;
  setFetchStatus(id: string, status: FetchStatus, error?: string): void;
  setTags(itemId: string, tagIds: string[], createdAt: Date): void;
  delete(id: string): void;
};
