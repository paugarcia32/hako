import { FeedEntryView } from "@hako/schemas";
import { z } from "zod";

export const FeedsPageSearch = z.object({
  view: FeedEntryView.optional().catch(undefined),
});
export type FeedsPageSearch = z.infer<typeof FeedsPageSearch>;
