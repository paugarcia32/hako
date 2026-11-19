import type { ItemGroupBy } from "./item-group-by.js";
import type { ItemSort } from "./item-sort.js";
import type { SmartViewLayout } from "./smart-view-layout.js";

export type SmartViewRecord = {
  id: string;
  name: string;
  query: string;
  icon: string;
  color: string;
  layout: SmartViewLayout;
  sort: ItemSort;
  groupBy: ItemGroupBy;
  position: number;
  createdAt: Date;
  updatedAt: Date;
};
