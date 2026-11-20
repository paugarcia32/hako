import { z } from "zod";
import { FeedEntryIds } from "./feed-entry-ids.js";

export const MarkEntriesRead = FeedEntryIds.extend({ read: z.boolean() });
export type MarkEntriesRead = z.infer<typeof MarkEntriesRead>;
