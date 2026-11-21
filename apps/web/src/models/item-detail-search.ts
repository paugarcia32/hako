import { z } from "zod";

export const ItemDetailSearch = z.object({
  existing: z.boolean().optional().catch(undefined),
  at: z.coerce.number().nonnegative().optional().catch(undefined),
  find: z.string().max(200).optional().catch(undefined),
});
export type ItemDetailSearch = z.infer<typeof ItemDetailSearch>;
