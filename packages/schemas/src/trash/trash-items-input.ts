import { z } from "zod";

export const TrashItemsInput = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) });
export type TrashItemsInput = z.infer<typeof TrashItemsInput>;
