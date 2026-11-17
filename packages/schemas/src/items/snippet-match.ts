import { z } from "zod";

export const SnippetMatch = z.object({
  start: z.number().int().nonnegative(),
  length: z.number().int().positive(),
});
export type SnippetMatch = z.infer<typeof SnippetMatch>;
