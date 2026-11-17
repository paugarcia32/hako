import type { ItemContentRecord } from "./item-content-record.js";

export type ItemContentRepository = {
  find(itemId: string): ItemContentRecord | undefined;
  upsert(content: ItemContentRecord): void;
  delete(itemId: string): void;
};
