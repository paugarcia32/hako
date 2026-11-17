import type { ItemRecord } from "@hako/db";

export type ItemPage = {
  items: ItemRecord[];
  nextCursor?: string;
};
