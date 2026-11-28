import { z } from "zod";

const count = z.number().int().nonnegative();

export const JobBatch = z.object({
  id: z.string(),
  kind: z.literal("import"),
  title: z.string(),
  total: count,
  active: count,
  done: count,
  failed: count,
});
export type JobBatch = z.infer<typeof JobBatch>;
