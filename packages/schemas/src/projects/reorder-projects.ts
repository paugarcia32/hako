import { z } from "zod";

export const ReorderProjects = z.object({ ids: z.array(z.string().min(1)) });
export type ReorderProjects = z.infer<typeof ReorderProjects>;
