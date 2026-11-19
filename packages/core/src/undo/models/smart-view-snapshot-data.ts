import { itemGroupBys, itemSorts, smartViewLayouts } from "@hako/db";
import { z } from "zod";

export const SmartViewSnapshotData = z.object({
  name: z.string(),
  query: z.string(),
  icon: z.string(),
  color: z.string(),
  layout: z.enum(smartViewLayouts),
  sort: z.enum(itemSorts),
  groupBy: z.enum(itemGroupBys),
  position: z.number(),
  createdAt: z.iso.datetime(),
});
export type SmartViewSnapshotData = z.infer<typeof SmartViewSnapshotData>;
