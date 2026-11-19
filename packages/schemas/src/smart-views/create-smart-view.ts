import { z } from "zod";
import { ItemGroupBy } from "../items/item-group-by.js";
import { ItemSort } from "../items/item-sort.js";
import { SmartViewColor } from "./smart-view-color.js";
import { SmartViewIcon } from "./smart-view-icon.js";
import { SmartViewLayout } from "./smart-view-layout.js";
import { SmartViewName } from "./smart-view-name.js";
import { SmartViewQuery } from "./smart-view-query.js";

export const CreateSmartView = z.object({
  name: SmartViewName,
  query: SmartViewQuery,
  icon: SmartViewIcon.optional(),
  color: SmartViewColor.optional(),
  layout: SmartViewLayout.optional(),
  sort: ItemSort.optional(),
  groupBy: ItemGroupBy.optional(),
});
export type CreateSmartView = z.infer<typeof CreateSmartView>;
