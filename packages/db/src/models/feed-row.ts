import type { FeedDestination } from "./feed-destination.js";
import type { FeedKind } from "./feed-kind.js";

export type FeedRow = {
  id: string;
  url: string;
  siteUrl?: string;
  kind: FeedKind;
  title: string;
  customTitle?: string;
  description?: string;
  faviconUrl?: string;
  destination: FeedDestination;
  destinationProjectId?: string;
  etag?: string;
  lastModified?: string;
  lastFetchedAt?: Date;
  lastSuccessAt?: Date;
  nextFetchAt: Date;
  consecutiveFailures: number;
  lastError?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};
