import { z } from "zod";
import { EntrySaveResult } from "./entry-save-result.js";
import { FeedEntry } from "./feed-entry.js";

export const SavedEntry = z.object({ entry: FeedEntry, result: EntrySaveResult });
export type SavedEntry = z.infer<typeof SavedEntry>;
