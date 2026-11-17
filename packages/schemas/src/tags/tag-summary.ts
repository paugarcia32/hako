import { z } from "zod";

export const TagSummary = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  itemCount: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type TagSummary = z.infer<typeof TagSummary>;
