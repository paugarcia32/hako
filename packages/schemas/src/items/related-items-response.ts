import { z } from "zod";
import { ItemSummary } from "./item-summary.js";

export const RelatedItemsResponse = z.object({ items: z.array(ItemSummary) });
export type RelatedItemsResponse = z.infer<typeof RelatedItemsResponse>;
