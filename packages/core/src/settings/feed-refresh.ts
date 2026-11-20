import type { Repositories } from "@hako/db";
import {
  type FeedRefreshMinutes,
  feedRefreshMinutesChoices,
} from "./models/feed-refresh-minutes.js";

export const feedRefreshKey = "feeds.refreshMinutes";
export const defaultFeedRefreshMinutes: FeedRefreshMinutes = 60;

export function readFeedRefreshMinutes(repos: Pick<Repositories, "settings">): FeedRefreshMinutes {
  const stored = repos.settings.get(feedRefreshKey);
  return feedRefreshMinutesChoices.find((m) => m === stored) ?? defaultFeedRefreshMinutes;
}

export function feedRefreshIntervalMs(repos: Pick<Repositories, "settings">): number {
  return readFeedRefreshMinutes(repos) * 60 * 1000;
}
