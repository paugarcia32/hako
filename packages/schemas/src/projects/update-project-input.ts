import { z } from "zod";
import { ProjectColor } from "./project-color.js";
import { ProjectDescription } from "./project-description.js";
import { ProjectIcon } from "./project-icon.js";
import { ProjectName } from "./project-name.js";

export const UpdateProjectInput = z.object({
  name: ProjectName.optional(),
  description: ProjectDescription.optional(),
  color: ProjectColor.optional(),
  icon: ProjectIcon.optional(),
});
export type UpdateProjectInput = z.infer<typeof UpdateProjectInput>;
