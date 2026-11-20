import { z } from "zod";

// Hako's own copy of the item's image; clients build its URL with the SDK (`assetUrl`).
export const ItemImage = z.object({
  id: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
export type ItemImage = z.infer<typeof ItemImage>;
