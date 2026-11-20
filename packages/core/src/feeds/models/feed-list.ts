import type { FeedWithUnread } from "@hako/db";

export type FeedList = {
  feeds: FeedWithUnread[];
  unreadCount: number;
  lastRefreshedAt?: Date;
};
