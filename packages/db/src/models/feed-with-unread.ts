import type { FeedRecord } from "./feed-record.js";

export type FeedWithUnread = FeedRecord & { unreadCount: number };
