import { z } from "zod";
import { Description } from "../common/description.js";
import { ProjectName } from "./project-name.js";

export const UpdateProjectInput = z.object({
  name: ProjectName.optional(),
  description: Description.optional(),
});
export type UpdateProjectInput = z.infer<typeof UpdateProjectInput>;
