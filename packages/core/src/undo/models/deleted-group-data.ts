import { z } from "zod";

// A deleted tag or project: enough to create it again with its items.
export const DeletedGroupData = z.object({
  name: z.string(),
  description: z.string().optional(),
  createdAt: z.iso.datetime(),
  itemIds: z.array(z.string()),
});
export type DeletedGroupData = z.infer<typeof DeletedGroupData>;
