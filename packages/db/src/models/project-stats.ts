import type { ItemStatusCounts } from "./item-status-counts.js";

// Over the project's live items.
export type ProjectStats = {
  itemCount: number;
  counts: ItemStatusCounts;
  lastItemAt?: Date;
};
