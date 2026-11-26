import { z } from "zod";
import { AgentOperation } from "./agent-operation.js";

export const AgentFeedOperation = AgentOperation.extend({
  agent: z.object({ id: z.string(), name: z.string(), deleted: z.boolean() }),
});
export type AgentFeedOperation = z.infer<typeof AgentFeedOperation>;
