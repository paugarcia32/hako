import { ProjectDeleteMode } from "@hako/schemas";
import { z } from "zod";

export const ProjectDeletedData = z.object({
  items: ProjectDeleteMode,
  count: z.number(),
  deletionId: z.string(),
  itemIds: z.array(z.string()),
  name: z.string(),
});
export type ProjectDeletedData = z.infer<typeof ProjectDeletedData>;
