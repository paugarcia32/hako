import { z } from "zod";
import { ProjectRef } from "../projects/project-ref.js";
import { FeedDestination } from "./feed-destination.js";
import { FeedKind } from "./feed-kind.js";

export const Feed = z.object({
  id: z.string(),
  url: z.string(),
  siteUrl: z.string().optional(),
  kind: FeedKind,
  // The custom title when set, otherwise the title from the feed.
  title: z.string(),
  feedTitle: z.string(),
  customTitle: z.string().optional(),
  description: z.string().optional(),
  faviconUrl: z.string().optional(),
  // A project destination whose project is gone or in the trash reads as "feeds".
  destination: FeedDestination,
  project: ProjectRef.optional(),
  unreadCount: z.number().int().nonnegative(),
  failing: z.boolean(),
  consecutiveFailures: z.number().int().nonnegative(),
  lastError: z.string().optional(),
  lastFetchedAt: z.iso.datetime().optional(),
  lastSuccessAt: z.iso.datetime().optional(),
  nextFetchAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
});
export type Feed = z.infer<typeof Feed>;
