import type { FeedKind } from "./feed-kind.js";
import type { ParsedFeedEntry } from "./parsed-feed-entry.js";

export type ParsedFeed = {
  kind: FeedKind;
  title: string;
  siteUrl?: string;
  description?: string;
  faviconUrl?: string;
  entries: ParsedFeedEntry[];
};
