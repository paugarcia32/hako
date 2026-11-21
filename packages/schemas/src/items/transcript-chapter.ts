import { z } from "zod";

export const TranscriptChapter = z.object({
  start: z.number().nonnegative(),
  title: z.string(),
});
export type TranscriptChapter = z.infer<typeof TranscriptChapter>;
