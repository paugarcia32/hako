import { z } from "zod";

export const projectDeleteModes = ["keep", "delete"] as const;
export const ProjectDeleteMode = z.enum(projectDeleteModes);
export type ProjectDeleteMode = z.infer<typeof ProjectDeleteMode>;
