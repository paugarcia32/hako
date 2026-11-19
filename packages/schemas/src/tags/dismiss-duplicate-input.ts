import { z } from "zod";

export const DismissDuplicateInput = z.object({
  tagIds: z.tuple([z.string().min(1), z.string().min(1)]),
});
export type DismissDuplicateInput = z.infer<typeof DismissDuplicateInput>;
