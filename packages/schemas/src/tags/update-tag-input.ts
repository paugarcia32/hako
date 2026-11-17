import { z } from "zod";
import { Description } from "../common/description.js";
import { TagName } from "./tag-name.js";

export const UpdateTagInput = z.object({
  name: TagName.optional(),
  description: Description.optional(),
});
export type UpdateTagInput = z.infer<typeof UpdateTagInput>;
