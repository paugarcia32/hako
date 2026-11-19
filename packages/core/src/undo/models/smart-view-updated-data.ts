import { itemGroupBys, itemSorts, smartViewLayouts } from "@hako/db";
import { z } from "zod";
import { fieldChangeSchema } from "../field-change-schema.js";

export const SmartViewUpdatedData = z.object({
  name: fieldChangeSchema(z.string()).optional(),
  query: fieldChangeSchema(z.string()).optional(),
  icon: fieldChangeSchema(z.string()).optional(),
  color: fieldChangeSchema(z.string()).optional(),
  layout: fieldChangeSchema(z.enum(smartViewLayouts)).optional(),
  sort: fieldChangeSchema(z.enum(itemSorts)).optional(),
  groupBy: fieldChangeSchema(z.enum(itemGroupBys)).optional(),
});
export type SmartViewUpdatedData = z.infer<typeof SmartViewUpdatedData>;
