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
  // Live items by status, and when the newest one was saved.
  counts: z.object({
    inbox: z.number().int().nonnegative(),
    read: z.number().int().nonnegative(),
    archived: z.number().int().nonnegative(),
  }),
  lastItemAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ProjectSummary = z.infer<typeof ProjectSummary>;
