import { z } from "zod";

export const ItemPanelSearch = z.object({
  item: z.string().min(1).optional().catch(undefined),
  at: z.coerce.number().nonnegative().optional().catch(undefined),
  find: z.string().max(200).optional().catch(undefined),
});
export type ItemPanelSearch = z.infer<typeof ItemPanelSearch>;
