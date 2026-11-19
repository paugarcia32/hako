import { z } from "zod";

export const ProjectDescription = z.string().trim().max(500);
export type ProjectDescription = z.infer<typeof ProjectDescription>;
