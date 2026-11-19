import { z } from "zod";
import { TrashedItem } from "./trashed-item.js";

export const TrashedItemDetail = TrashedItem.extend({
  contentMd: z.string().optional(),
  wordCount: z.number().int().nonnegative().optional(),
});
export type TrashedItemDetail = z.infer<typeof TrashedItemDetail>;
