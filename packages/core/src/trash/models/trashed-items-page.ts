import type { TrashedItemRecord } from "@hako/db";

export type TrashedItemsPage = {
  items: TrashedItemRecord[];
  nextCursor?: string;
};
