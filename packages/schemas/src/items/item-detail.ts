import { z } from "zod";
import { ItemFetch } from "./item-fetch.js";
import { ItemSummary } from "./item-summary.js";

export const ItemDetail = ItemSummary.extend({
  contentMd: z.string().optional(),
  wordCount: z.number().int().nonnegative().optional(),
  fetch: ItemFetch.optional(),
  // Ways Hako tried in the last fetch, in order (`page`, `oembed`, `metadata`…). Kept on the item.
  fetchTried: z.array(z.string()).optional(),
});
export type ItemDetail = z.infer<typeof ItemDetail>;
