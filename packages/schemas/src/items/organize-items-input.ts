import { z } from "zod";
import { TagName } from "../tags/tag-name.js";

export const OrganizeItemsInput = z
  .object({
    ids: z.array(z.string().min(1)).min(1).max(1000),
    // `null` takes the items out of their project, as in UpdateItemInput.
    projectId: z.string().min(1).nullable().optional(),
    addTags: z.array(TagName).min(1).max(50).optional(),
  })
  .refine((input) => input.projectId !== undefined || input.addTags !== undefined, {
    message: "Give a project or tags to add",
  });
export type OrganizeItemsInput = z.infer<typeof OrganizeItemsInput>;
