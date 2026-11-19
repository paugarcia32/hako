import { z } from "zod";

export const TagExistsDetails = z.object({
  existingTag: z.object({ id: z.string(), name: z.string() }),
});
export type TagExistsDetails = z.infer<typeof TagExistsDetails>;
