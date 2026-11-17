import { z } from "zod";

export const ProjectName = z.string().trim().min(1).max(100);
export type ProjectName = z.infer<typeof ProjectName>;
