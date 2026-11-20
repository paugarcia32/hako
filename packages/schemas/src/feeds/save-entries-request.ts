import { z } from "zod";
import { FeedEntryIds } from "./feed-entry-ids.js";

export const SaveEntriesRequest = FeedEntryIds.extend({
  projectId: z.string().min(1).optional(),
});
export type SaveEntriesRequest = z.infer<typeof SaveEntriesRequest>;
