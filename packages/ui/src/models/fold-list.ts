import type { LeavingItem } from "./leaving-item.js";

export type FoldList<T> = {
  ids: string;
  items: T[];
  resetKey: string;
  leaving: ReadonlyMap<string, LeavingItem<T>>;
  left: ReadonlySet<string>;
  returning: ReadonlySet<string>;
};
