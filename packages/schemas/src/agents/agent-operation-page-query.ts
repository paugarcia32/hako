import { z } from "zod";

export const AgentOperationPageQuery = z.object({ cursor: z.string().min(1).optional() });
export type AgentOperationPageQuery = z.infer<typeof AgentOperationPageQuery>;
