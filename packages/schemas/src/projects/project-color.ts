import { z } from "zod";

// "neutral" plus the project-* palette of the design tokens; smart views share it.
export const projectColors = ["neutral", "slate", "teal", "sky", "rose", "sand", "moss"] as const;
export const ProjectColor = z.enum(projectColors);
export type ProjectColor = z.infer<typeof ProjectColor>;
