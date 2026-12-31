import { z } from "zod";
import { SaveEntryRequest } from "../feeds/save-entry-request.js";

export const SaveFeedEntryToolInput = SaveEntryRequest.extend({
  id: z.string().min(1).describe("The id of the entry, from list_feed_entries"),
});
export type SaveFeedEntryToolInput = z.infer<typeof SaveFeedEntryToolInput>;
