import { z } from "zod";

export const AgentSession = z.object({
  // The id of the session's first operation.
  id: z.string(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
  size: z.number().int().positive(),
  // 1 for the session's first operation.
  position: z.number().int().positive(),
});
export type AgentSession = z.infer<typeof AgentSession>;
