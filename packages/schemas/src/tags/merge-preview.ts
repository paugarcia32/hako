import { z } from "zod";

export const MergePreview = z.object({
  itemsGaining: z.number().int(),
  itemsAlreadyHaving: z.number().int(),
  smartViewsUpdated: z.array(z.object({ id: z.string(), name: z.string() })),
});
export type MergePreview = z.infer<typeof MergePreview>;
