import { z } from "zod";
import { AgentSessionGapMinutes } from "../agents/agent-session-gap-minutes.js";
import { SmartViewLayout } from "../smart-views/smart-view-layout.js";
import { FeedRefreshMinutes } from "./feed-refresh-minutes.js";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const AppSettings = z.object({
  trashRetentionDays: TrashRetentionDays,
  feedRefreshMinutes: FeedRefreshMinutes,
  archiveFallback: z.boolean(),
  agentSessionGapMinutes: AgentSessionGapMinutes,
  defaultLayout: SmartViewLayout,
});
export type AppSettings = z.infer<typeof AppSettings>;
