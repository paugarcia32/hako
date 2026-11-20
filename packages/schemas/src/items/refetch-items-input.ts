import { z } from "zod";

export const RefetchItemsInput = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) });
export type RefetchItemsInput = z.infer<typeof RefetchItemsInput>;
