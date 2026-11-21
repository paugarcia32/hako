import { z } from "zod";

export const ItemPanelSearch = z.object({ item: z.string().min(1).optional().catch(undefined) });
export type ItemPanelSearch = z.infer<typeof ItemPanelSearch>;
