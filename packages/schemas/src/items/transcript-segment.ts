import { z } from "zod";

export const TranscriptSegment = z.object({
  // Seconds from the start of the video.
  start: z.number().nonnegative(),
  text: z.string(),
});
export type TranscriptSegment = z.infer<typeof TranscriptSegment>;
