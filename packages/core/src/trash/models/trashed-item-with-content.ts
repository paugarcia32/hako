import type { ItemContentRecord, TrashedItemRecord } from "@hako/db";

export type TrashedItemWithContent = {
  item: TrashedItemRecord;
  content?: ItemContentRecord;
};
