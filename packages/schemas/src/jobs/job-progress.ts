import { z } from "zod";

export const JobProgress = z.object({
  step: z.string().optional(),
  done: z.number().int().nonnegative().optional(),
  total: z.number().int().nonnegative().optional(),
});
export type JobProgress = z.infer<typeof JobProgress>;
