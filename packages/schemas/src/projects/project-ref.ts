import { z } from "zod";

export const ProjectRef = z.object({ id: z.string(), name: z.string() });
export type ProjectRef = z.infer<typeof ProjectRef>;
