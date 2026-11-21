import type { FeedEntryRecord } from "./feed-entry-record.js";
import type { TimeIdCursor } from "./time-id-cursor.js";

export type FeedEntryPage = { entries: FeedEntryRecord[]; next?: TimeIdCursor };
