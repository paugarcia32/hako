import { ProjectDeleteMode } from "@hako/schemas";
import { z } from "zod";

export const ProjectRestoredData = z.object({
  deletionId: z.string(),
  items: ProjectDeleteMode,
  itemIds: z.array(z.string()),
});
export type ProjectRestoredData = z.infer<typeof ProjectRestoredData>;
