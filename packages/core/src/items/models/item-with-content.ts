import type { ItemContentRecord, ItemRecord } from "@hako/db";

export type ItemWithContent = {
  item: ItemRecord;
  content?: ItemContentRecord;
};
