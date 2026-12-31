import { z } from "zod";
import { UpdateProjectInput } from "../projects/update-project-input.js";

export const UpdateProjectToolInput = UpdateProjectInput.extend({
  id: z.string().min(1),
  description: UpdateProjectInput.shape.description.describe("Empty text removes it"),
});
export type UpdateProjectToolInput = z.infer<typeof UpdateProjectToolInput>;
