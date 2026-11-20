import type { FeedRow } from "./feed-row.js";
import type { ProjectRef } from "./project-ref.js";

export type FeedRecord = FeedRow & {
  // The destination project when it is still live.
  project?: ProjectRef;
};
