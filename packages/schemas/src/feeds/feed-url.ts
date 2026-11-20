import { z } from "zod";

export const FeedUrl = z.string().trim().min(1).max(2048);
export type FeedUrl = z.infer<typeof FeedUrl>;
