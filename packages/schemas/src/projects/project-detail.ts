import { z } from "zod";
import { ProjectSummary } from "./project-summary.js";

const Count = z.number().int().nonnegative();

export const ProjectDetail = ProjectSummary.extend({
  counts: z.object({ inbox: Count, read: Count, archived: Count }),
});
export type ProjectDetail = z.infer<typeof ProjectDetail>;
