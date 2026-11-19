import { z } from "zod";
import { ItemSummary } from "../items/item-summary.js";

export const TrashedItem = ItemSummary.extend({
  state: z.literal("trashed"),
  deletionId: z.string(),
  deletedAt: z.iso.datetime(),
});
export type TrashedItem = z.infer<typeof TrashedItem>;
