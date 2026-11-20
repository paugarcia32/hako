import { z } from "zod";
import { FeedRefreshMinutes } from "./feed-refresh-minutes.js";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const AppSettings = z.object({
  trashRetentionDays: TrashRetentionDays,
  feedRefreshMinutes: FeedRefreshMinutes,
  archiveFallback: z.boolean(),
});
export type AppSettings = z.infer<typeof AppSettings>;
