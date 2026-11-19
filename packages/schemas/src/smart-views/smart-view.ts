import { z } from "zod";
import { ItemGroupBy } from "../items/item-group-by.js";
import { ItemSort } from "../items/item-sort.js";
import { BrokenRef } from "./broken-ref.js";
import { SmartViewColor } from "./smart-view-color.js";
import { SmartViewIcon } from "./smart-view-icon.js";
import { SmartViewLayout } from "./smart-view-layout.js";

export const SmartView = z.object({
  id: z.string(),
  name: z.string(),
  query: z.string(),
  icon: SmartViewIcon,
  color: SmartViewColor,
  layout: SmartViewLayout,
  sort: ItemSort,
  groupBy: ItemGroupBy,
  position: z.number().int(),
  brokenRefs: z.array(BrokenRef),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SmartView = z.infer<typeof SmartView>;
