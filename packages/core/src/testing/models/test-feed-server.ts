import type { FetchedFeed, FetchFeed } from "@hako/extractors";

export type TestFeedServer = {
  fetchFeed: FetchFeed;
  // What each URL answers; an Error is thrown.
  routes: Map<string, FetchedFeed | Error>;
  requests: { url: string; etag?: string; lastModified?: string }[];
};
