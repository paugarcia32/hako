import { z } from "zod";
import { FeedKind } from "./feed-kind.js";

export const FeedRef = z.object({
  id: z.string(),
  title: z.string(),
  kind: FeedKind,
  faviconUrl: z.string().optional(),
});
export type FeedRef = z.infer<typeof FeedRef>;
