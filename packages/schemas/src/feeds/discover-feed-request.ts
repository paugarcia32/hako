import { z } from "zod";
import { FeedUrl } from "./feed-url.js";

export const DiscoverFeedRequest = z.object({ url: FeedUrl });
export type DiscoverFeedRequest = z.infer<typeof DiscoverFeedRequest>;
