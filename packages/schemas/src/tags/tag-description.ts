import { z } from "zod";

export const TagDescription = z.string().trim().max(500);
export type TagDescription = z.infer<typeof TagDescription>;
