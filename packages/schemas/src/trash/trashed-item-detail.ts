import { z } from "zod";
import { TrashedItem } from "./trashed-item.js";

export const TrashedItemDetail = TrashedItem.extend({
  contentMd: z.string().optional(),
});
export type TrashedItemDetail = z.infer<typeof TrashedItemDetail>;
