import type { Feed } from "@hako/schemas";

export type FeedDialogState = {
  kind: "rename" | "destination" | "url" | "unsubscribe";
  feed: Feed;
};
