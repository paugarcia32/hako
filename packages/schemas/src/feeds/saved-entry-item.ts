import { z } from "zod";
import { ProjectRef } from "../projects/project-ref.js";

export const SavedEntryItem = z.object({
  id: z.string(),
  project: ProjectRef.optional(),
  state: z.enum(["live", "trashed"]),
});
export type SavedEntryItem = z.infer<typeof SavedEntryItem>;
