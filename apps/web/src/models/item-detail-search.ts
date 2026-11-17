import { z } from "zod";

export const ItemDetailSearch = z.object({ existing: z.boolean().optional().catch(undefined) });
export type ItemDetailSearch = z.infer<typeof ItemDetailSearch>;
