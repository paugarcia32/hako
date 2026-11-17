import { z } from "zod";

export const ProjectSummary = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  itemCount: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ProjectSummary = z.infer<typeof ProjectSummary>;
