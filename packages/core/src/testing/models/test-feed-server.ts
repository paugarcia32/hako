import type { FetchedFeed, FetchFeed } from "@hako/extractors";

export type TestFeedServer = {
  fetchFeed: FetchFeed;
  routes: Map<string, FetchedFeed | Error>;
  requests: { url: string; etag?: string; lastModified?: string }[];
};
