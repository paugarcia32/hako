import { z } from "zod";
import { ProjectColor } from "./project-color.js";
import { ProjectIcon } from "./project-icon.js";

export const ProjectRef = z.object({
  id: z.string(),
  name: z.string(),
  color: ProjectColor,
  icon: ProjectIcon,
});
export type ProjectRef = z.infer<typeof ProjectRef>;
