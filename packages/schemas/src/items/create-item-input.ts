import { z } from "zod";
import { TagName } from "../tags/tag-name.js";
import { ItemUrl } from "./item-url.js";

export const CreateItemInput = z.object({
  url: ItemUrl,
  projectId: z.string().min(1).optional(),
  tags: z.array(TagName).max(50).optional(),
});
export type CreateItemInput = z.infer<typeof CreateItemInput>;
