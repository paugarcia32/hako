import { z } from "zod";
import { AgentSessionGapMinutes } from "../agents/agent-session-gap-minutes.js";
import { SmartViewLayout } from "../smart-views/smart-view-layout.js";
import { FeedRefreshMinutes } from "./feed-refresh-minutes.js";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const UpdateAppSettings = z.object({
  trashRetentionDays: TrashRetentionDays.optional(),
  feedRefreshMinutes: FeedRefreshMinutes.optional(),
  archiveFallback: z.boolean().optional(),
  agentSessionGapMinutes: AgentSessionGapMinutes.optional(),
  defaultLayout: SmartViewLayout.optional(),
});
export type UpdateAppSettings = z.infer<typeof UpdateAppSettings>;
