import { z } from "zod";

export const TrashItemsResponse = z.object({
  deletionId: z.string().optional(),
  trashed: z.array(z.string()),
  ignored: z.array(z.string()),
});
export type TrashItemsResponse = z.infer<typeof TrashItemsResponse>;
