import { z } from "zod";
import { FeedDestination } from "./feed-destination.js";
import { FeedTitle } from "./feed-title.js";
import { FeedUrl } from "./feed-url.js";

export const UpdateFeed = z
  .object({
    // null clears the custom title, so the title from the feed shows again.
    customTitle: FeedTitle.nullable().optional(),
    url: FeedUrl.optional(),
    destination: FeedDestination.optional(),
    projectId: z.string().min(1).optional(),
  })
  .refine((v) => v.destination !== "project" || v.projectId !== undefined, {
    message: "A project destination needs a projectId",
    path: ["projectId"],
  });
export type UpdateFeed = z.infer<typeof UpdateFeed>;
