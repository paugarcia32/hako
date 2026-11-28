import type { ItemStatus } from "@hako/db";
import type { JobRequest } from "@hako/jobs";

export type NewLink = {
  url: string;
  urlNormalized: string;
  // Used until extraction finds a better one (title source stays "default").
  title?: string;
  description?: string;
  imageUrl?: string;
  tagNames: string[];
  projectId?: string;
  sourceFeedId?: string;
  createdAt?: Date;
  status?: ItemStatus;
  fetch: false | Pick<JobRequest, "priority" | "batchId">;
};
