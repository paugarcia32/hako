import { z } from "zod";
import { FeedRefreshMinutes } from "./feed-refresh-minutes.js";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const UpdateAppSettings = z.object({
  trashRetentionDays: TrashRetentionDays.optional(),
  feedRefreshMinutes: FeedRefreshMinutes.optional(),
  archiveFallback: z.boolean().optional(),
});
export type UpdateAppSettings = z.infer<typeof UpdateAppSettings>;
