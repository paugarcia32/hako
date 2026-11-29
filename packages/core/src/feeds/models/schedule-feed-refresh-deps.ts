import type { FeedJobsDeps } from "./feed-jobs-deps.js";

export type ScheduleFeedRefreshDeps = FeedJobsDeps & { userId: string };
