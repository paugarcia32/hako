import { z } from "zod";

export const ItemImage = z.object({
  id: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
export type ItemImage = z.infer<typeof ItemImage>;
