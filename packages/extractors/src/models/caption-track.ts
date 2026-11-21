import { z } from "zod";

export const CaptionTrack = z.object({
  baseUrl: z.string(),
  languageCode: z.string(),
  kind: z.string().optional(),
});

export type CaptionTrack = z.infer<typeof CaptionTrack>;
