import { z } from "zod";

export const TranscriptSegment = z.object({
  start: z.number().nonnegative(),
  text: z.string(),
});
export type TranscriptSegment = z.infer<typeof TranscriptSegment>;
