import type { FeedDestination } from "@hako/db";

export type FeedChanges = {
  customTitle?: string;
  clearCustomTitle?: boolean;
  url?: string;
  destination?: FeedDestination;
  projectId?: string;
};
