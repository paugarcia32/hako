import { z } from "zod";

export const FeedTitle = z.string().trim().min(1).max(200);
export type FeedTitle = z.infer<typeof FeedTitle>;
