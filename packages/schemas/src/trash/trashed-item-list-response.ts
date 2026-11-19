import { z } from "zod";
import { TrashedItem } from "./trashed-item.js";

export const TrashedItemListResponse = z.object({
  items: z.array(TrashedItem),
  nextCursor: z.string().optional(),
});
export type TrashedItemListResponse = z.infer<typeof TrashedItemListResponse>;
