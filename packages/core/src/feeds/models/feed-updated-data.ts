import { z } from "zod";
import { fieldChangeSchema } from "../../undo/field-change-schema.js";

export const FeedUpdatedData = z.object({
  customTitle: fieldChangeSchema(z.string()).optional(),
  url: fieldChangeSchema(z.string()).optional(),
  destination: fieldChangeSchema(z.enum(["feeds", "inbox", "project"])).optional(),
  projectId: fieldChangeSchema(z.string()).optional(),
});
export type FeedUpdatedData = z.infer<typeof FeedUpdatedData>;
