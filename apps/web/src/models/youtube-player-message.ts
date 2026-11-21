import { z } from "zod";

export const YouTubePlayerMessage = z.object({
  event: z.string(),
  info: z.object({ currentTime: z.number().optional() }).optional(),
});
export type YouTubePlayerMessage = z.infer<typeof YouTubePlayerMessage>;
