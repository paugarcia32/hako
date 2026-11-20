import type { FeedKind } from "./feed-kind.js";

export type FeedEntryFeed = {
  id: string;
  title: string;
  kind: FeedKind;
  faviconUrl?: string;
};
