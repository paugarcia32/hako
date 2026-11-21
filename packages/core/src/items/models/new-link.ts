import type { ItemStatus } from "@hako/db";
import type { JobRequest } from "@hako/jobs";

export type NewLink = {
  url: string;
  urlNormalized: string;
  // Used until extraction finds a better one (title source stays "default").
  title?: string;
  description?: string;
  imageUrl?: string;
  // Already resolved with `resolveTagNames`.
  tagNames: string[];
  projectId?: string;
  sourceFeedId?: string;
  // Defaults: now, and inbox.
  createdAt?: Date;
  status?: ItemStatus;
  // `false` keeps it as a link (`fetch_status = skipped`); otherwise extra job fields
  // (priority, batch) for its fetch.
  fetch: false | Pick<JobRequest, "priority" | "batchId">;
};
