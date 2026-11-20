import type { FeedEntryRow } from "@hako/db";

export type StoredEntries = { inserted: FeedEntryRow[]; updated: number };
