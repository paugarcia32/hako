import { z } from "zod";
import { ItemGroupCount } from "./item-group-count.js";
import { ItemSummary } from "./item-summary.js";

export const ItemListResponse = z.object({
  items: z.array(ItemSummary),
  groups: z.array(ItemGroupCount).optional(),
  nextCursor: z.string().optional(),
});
export type ItemListResponse = z.infer<typeof ItemListResponse>;
