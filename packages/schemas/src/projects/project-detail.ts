import type { z } from "zod";
import { ProjectSummary } from "./project-summary.js";

// The list already carries the counts by status; kept as its own name for GET /api/projects/:id.
export const ProjectDetail = ProjectSummary;
export type ProjectDetail = z.infer<typeof ProjectDetail>;
