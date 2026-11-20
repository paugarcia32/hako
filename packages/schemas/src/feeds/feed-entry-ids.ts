import { z } from "zod";

export const FeedEntryIds = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) });
export type FeedEntryIds = z.infer<typeof FeedEntryIds>;
