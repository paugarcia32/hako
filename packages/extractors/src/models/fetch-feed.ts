import type { ConditionalRequest } from "./conditional-request.js";
import type { FetchedFeed } from "./fetched-feed.js";

export type FetchFeed = (url: string, conditional?: ConditionalRequest) => Promise<FetchedFeed>;
