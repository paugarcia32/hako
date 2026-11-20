import { z } from "zod";

export const DiscoveredFeedEntry = z.object({
  title: z.string(),
  url: z.string().optional(),
  publishedAt: z.iso.datetime().optional(),
});
export type DiscoveredFeedEntry = z.infer<typeof DiscoveredFeedEntry>;
