import { z } from "zod";

export const TrashPageSearch = z.object({
  confirm: z.literal("empty").optional().catch(undefined),
});
export type TrashPageSearch = z.infer<typeof TrashPageSearch>;
