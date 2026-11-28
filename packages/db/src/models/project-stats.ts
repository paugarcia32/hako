import type { ItemStatusCounts } from "./item-status-counts.js";

export type ProjectStats = {
  itemCount: number;
  counts: ItemStatusCounts;
  lastItemAt?: Date;
};
