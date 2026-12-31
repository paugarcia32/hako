import { z } from "zod";
import { UpdateItemInput } from "../items/update-item-input.js";

export const UpdateItemToolInput = UpdateItemInput.extend({
  id: z.string().min(1),
  projectId: UpdateItemInput.shape.projectId.describe("null takes the item out of its project"),
  tags: UpdateItemInput.shape.tags.describe(
    "Replaces ALL the item's tags. To only add tags, use organize_items",
  ),
});
export type UpdateItemToolInput = z.infer<typeof UpdateItemToolInput>;
