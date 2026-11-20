import { z } from "zod";
import { DiscoveredFeed } from "./discovered-feed.js";

export const DiscoverFeedResponse = z.object({ feeds: z.array(DiscoveredFeed) });
export type DiscoverFeedResponse = z.infer<typeof DiscoverFeedResponse>;
