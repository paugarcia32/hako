import { z } from "zod";
import { Description } from "../common/description.js";
import { TagName } from "../tags/tag-name.js";
import { ItemStatus } from "./item-status.js";
import { ItemTitle } from "./item-title.js";
import { ItemUrl } from "./item-url.js";

export const UpdateItemInput = z.object({
  title: ItemTitle.optional(),
  // `null` or an empty string clears it.
  description: Description.nullable().optional(),
  // Normalized and deduplicated like a save; the item is fetched again.
  url: ItemUrl.optional(),
  status: ItemStatus.optional(),
  // `null` clears the project; see docs/decisions.md. The route maps it before calling core.
  projectId: z.string().min(1).nullable().optional(),
  tags: z.array(TagName).max(50).optional(),
});
export type UpdateItemInput = z.infer<typeof UpdateItemInput>;
