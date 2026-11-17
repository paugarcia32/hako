import { z } from "zod";
import { ProjectSummary } from "./project-summary.js";

export const ProjectListResponse = z.object({ projects: z.array(ProjectSummary) });
export type ProjectListResponse = z.infer<typeof ProjectListResponse>;
