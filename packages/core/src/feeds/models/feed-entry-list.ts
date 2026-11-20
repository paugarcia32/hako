import type { FeedEntryRecord } from "@hako/db";

export type FeedEntryList = { entries: FeedEntryRecord[]; nextCursor?: string };
