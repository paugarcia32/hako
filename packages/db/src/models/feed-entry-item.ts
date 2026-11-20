import type { ProjectRef } from "./project-ref.js";

export type FeedEntryItem = {
  id: string;
  project?: ProjectRef;
  trashed: boolean;
};
