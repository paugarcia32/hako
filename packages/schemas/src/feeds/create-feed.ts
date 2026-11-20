import { z } from "zod";
import { FeedDestination } from "./feed-destination.js";
import { FeedTitle } from "./feed-title.js";
import { FeedUrl } from "./feed-url.js";

export const CreateFeed = z
  .object({
    url: FeedUrl,
    customTitle: FeedTitle.optional(),
    destination: FeedDestination.default("feeds"),
    projectId: z.string().min(1).optional(),
  })
  .refine((v) => v.destination !== "project" || v.projectId !== undefined, {
    message: "A project destination needs a projectId",
    path: ["projectId"],
  });
export type CreateFeed = z.infer<typeof CreateFeed>;
