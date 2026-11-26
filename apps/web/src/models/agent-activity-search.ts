import { AgentFeedPeriod } from "@hako/schemas";
import { z } from "zod";

export const AgentActivitySearch = z.object({
  agent: z.string().min(1).optional().catch(undefined),
  period: AgentFeedPeriod.optional().catch(undefined),
});
export type AgentActivitySearch = z.infer<typeof AgentActivitySearch>;
