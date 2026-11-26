import { z } from "zod";
import { AgentFeedPeriod, defaultAgentFeedPeriod } from "./agent-feed-period.js";

export const AgentFeedQuery = z.object({
  cursor: z.string().min(1).optional(),
  // An API key id.
  agent: z.string().min(1).optional(),
  since: AgentFeedPeriod.default(defaultAgentFeedPeriod),
});
export type AgentFeedQuery = z.infer<typeof AgentFeedQuery>;
