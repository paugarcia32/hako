import { z } from "zod";
import { ProjectColor } from "./project-color.js";
import { ProjectIcon } from "./project-icon.js";

export const ProjectSummary = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  color: ProjectColor,
  icon: ProjectIcon,
  position: z.number().int(),
  itemCount: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ProjectSummary = z.infer<typeof ProjectSummary>;
