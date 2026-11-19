import { z } from "zod";

export const ItemRestoredData = z.object({
  deletionId: z.string(),
  projectCleared: z.string().optional(),
});
export type ItemRestoredData = z.infer<typeof ItemRestoredData>;
