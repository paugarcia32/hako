import { z } from "zod";
import { AgentOperation } from "./agent-operation.js";
import { AgentSummary } from "./agent-summary.js";

export const AgentOperationPage = z.object({
  agent: AgentSummary,
  operations: z.array(AgentOperation),
  nextCursor: z.string().optional(),
});
export type AgentOperationPage = z.infer<typeof AgentOperationPage>;
