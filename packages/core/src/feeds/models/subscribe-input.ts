import type { FeedDestination } from "@hako/db";

export type SubscribeInput = {
  url: string;
  customTitle?: string;
  destination: FeedDestination;
  projectId?: string;
};
