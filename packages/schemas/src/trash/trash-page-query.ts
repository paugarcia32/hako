import { z } from "zod";

export const TrashPageQuery = z.object({ cursor: z.string().min(1).optional() });
export type TrashPageQuery = z.infer<typeof TrashPageQuery>;
