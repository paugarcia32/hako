import { z } from "zod";
import { AgentSummary } from "./agent-summary.js";

export const AgentListResponse = z.object({ agents: z.array(AgentSummary) });
export type AgentListResponse = z.infer<typeof AgentListResponse>;
