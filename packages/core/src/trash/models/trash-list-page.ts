import type { TrashEntry } from "./trash-entry.js";

export type TrashListPage = {
  entries: TrashEntry[];
  itemCount: number;
  nextCursor?: string;
};
