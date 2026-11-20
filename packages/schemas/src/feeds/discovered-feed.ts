import { z } from "zod";
import { DiscoveredFeedEntry } from "./discovered-feed-entry.js";
import { FeedKind } from "./feed-kind.js";

export const DiscoveredFeed = z.object({
  url: z.string(),
  title: z.string(),
  kind: FeedKind,
  siteUrl: z.string().optional(),
  faviconUrl: z.string().optional(),
  entryCountPerMonth: z.number().int().nonnegative(),
  lastEntryAt: z.iso.datetime().optional(),
  latest: z.array(DiscoveredFeedEntry),
  // Set when this feed is already followed.
  existingFeedId: z.string().optional(),
});
export type DiscoveredFeed = z.infer<typeof DiscoveredFeed>;
