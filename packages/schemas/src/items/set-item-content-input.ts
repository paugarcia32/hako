import { z } from "zod";

export const maxPastedTextLength = 1_000_000;

export const SetItemContentInput = z.object({
  markdown: z.string().trim().min(1).max(maxPastedTextLength),
});
export type SetItemContentInput = z.infer<typeof SetItemContentInput>;
