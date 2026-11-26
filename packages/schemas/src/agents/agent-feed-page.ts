import { z } from "zod";
import { AgentFeedOperation } from "./agent-feed-operation.js";

export const AgentFeedPage = z.object({
  operations: z.array(AgentFeedOperation),
  nextCursor: z.string().optional(),
});
export type AgentFeedPage = z.infer<typeof AgentFeedPage>;
