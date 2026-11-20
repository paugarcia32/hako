import type { FeedEntryCursor } from "./feed-entry-cursor.js";
import type { FeedEntryRecord } from "./feed-entry-record.js";

export type FeedEntryPage = { entries: FeedEntryRecord[]; next?: FeedEntryCursor };
