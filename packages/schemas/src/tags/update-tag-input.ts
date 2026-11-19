import { z } from "zod";
import { TagDescription } from "./tag-description.js";
import { TagName } from "./tag-name.js";

export const UpdateTagInput = z.object({
  name: TagName.optional(),
  description: TagDescription.optional(),
});
export type UpdateTagInput = z.infer<typeof UpdateTagInput>;
