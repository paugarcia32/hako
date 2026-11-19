import { z } from "zod";

export const MergeTagsInput = z.object({
  sourceIds: z.array(z.string().min(1)).min(1).max(1000),
  targetId: z.string().min(1),
});
export type MergeTagsInput = z.infer<typeof MergeTagsInput>;
