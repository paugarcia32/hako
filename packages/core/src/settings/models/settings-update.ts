import type { SmartViewLayout } from "@hako/db";
import type { FeedRefreshMinutes } from "./feed-refresh-minutes.js";
import type { TrashRetention } from "./trash-retention.js";

export type SettingsUpdate = {
  trashRetention?: TrashRetention;
  feedRefreshMinutes?: FeedRefreshMinutes;
  archiveFallback?: boolean;
  agentSessionGapMinutes?: number;
  defaultLayout?: SmartViewLayout;
};
