import { z } from "zod";

// `step` is a stable code (`fetching_page`, `extracting_text`…); clients map it to text.
export const JobProgress = z.object({
  step: z.string().optional(),
  done: z.number().int().nonnegative().optional(),
  total: z.number().int().nonnegative().optional(),
});
export type JobProgress = z.infer<typeof JobProgress>;
