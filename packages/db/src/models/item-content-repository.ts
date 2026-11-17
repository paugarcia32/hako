import type { ItemContentRecord } from "./item-content-record.js";

export type ItemContentRepository = {
  find(itemId: string): ItemContentRecord | undefined;
  listIdsIndexedBefore(version: number): string[];
  upsert(content: ItemContentRecord): void;
  setIndexVersion(itemId: string, version: number): void;
  delete(itemId: string): void;
};
