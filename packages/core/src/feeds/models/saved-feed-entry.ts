import type { FeedEntryRecord } from "@hako/db";
import type { EntrySaveResult } from "./entry-save-result.js";

export type SavedFeedEntry = { entry: FeedEntryRecord; result: EntrySaveResult };
