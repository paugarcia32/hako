import { z } from "zod";
import { ItemSummary } from "./item-summary.js";

export const ItemListResponse = z.object({
  items: z.array(ItemSummary),
  nextCursor: z.string().optional(),
});
export type ItemListResponse = z.infer<typeof ItemListResponse>;
