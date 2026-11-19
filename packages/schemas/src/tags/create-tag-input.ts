import { z } from "zod";
import { TagDescription } from "./tag-description.js";
import { TagName } from "./tag-name.js";

export const CreateTagInput = z.object({
  name: TagName,
  description: TagDescription.optional(),
});
export type CreateTagInput = z.infer<typeof CreateTagInput>;
