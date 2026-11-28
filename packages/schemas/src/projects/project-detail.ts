import type { z } from "zod";
import { ProjectSummary } from "./project-summary.js";

export const ProjectDetail = ProjectSummary;
export type ProjectDetail = z.infer<typeof ProjectDetail>;
