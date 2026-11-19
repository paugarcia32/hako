import { z } from "zod";

export const TrashItemsResponse = z.object({
  // Absent when nothing was moved (every id unknown or already in the trash).
  deletionId: z.string().optional(),
  trashed: z.array(z.string()),
  ignored: z.array(z.string()),
});
export type TrashItemsResponse = z.infer<typeof TrashItemsResponse>;
