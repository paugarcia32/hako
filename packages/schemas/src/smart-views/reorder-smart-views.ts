import { z } from "zod";

export const ReorderSmartViews = z.object({ ids: z.array(z.string().min(1)) });
export type ReorderSmartViews = z.infer<typeof ReorderSmartViews>;
