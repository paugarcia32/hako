import { z } from "zod";
import { ItemFetch } from "./item-fetch.js";
import { ItemSummary } from "./item-summary.js";

export const ItemDetail = ItemSummary.extend({
  contentMd: z.string().optional(),
  wordCount: z.number().int().nonnegative().optional(),
  fetch: ItemFetch.optional(),
});
export type ItemDetail = z.infer<typeof ItemDetail>;
