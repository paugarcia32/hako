import { z } from "zod";

export const StoreItemImagePayload = z.object({
  itemId: z.string().min(1),
  // Image URLs to try in order; the first one Hako can use becomes the item's image.
  candidates: z.array(z.url()).min(1).max(10),
});
export type StoreItemImagePayload = z.infer<typeof StoreItemImagePayload>;
